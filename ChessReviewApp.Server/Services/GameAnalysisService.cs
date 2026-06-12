using ChessReviewApp.Server.Models;
using ChessReviewApp.Server.Services;
using Microsoft.AspNetCore.SignalR;
using ChessReviewApp.Server.Hubs;
using System.Threading.Tasks;
using System.Collections.Generic;
using System;
using System.Linq;


namespace ChessReviewApp.Server.Services
{
    public class GameAnalysisService : IGameAnalysisService
    {
        private readonly IHubContext<ChessHub> _hubContext;
        private readonly string _stockfishPath;
        private readonly int _defaultDepth;
        private readonly double _accuracyPenaltyFactor;
        public GameAnalysisService(IHubContext<ChessHub> hubContext, IConfiguration configuration)
        {
            _hubContext = hubContext;
            _stockfishPath = configuration["ChessSettings:StockfishPath"] 
                ?? throw new InvalidOperationException("Stockfish path is not configured.");
            _defaultDepth = int.Parse(configuration["ChessSettings:DefaultDepth"] ?? "16");
            _accuracyPenaltyFactor = double.Parse(configuration["ChessSettings:AccuracyPenaltyFactor"] ?? "16");
        }

        public async Task<AnalysisResultDto> AnalyzeGameAsync(MoveData[] movesData, string analysisId, int whiteElo, int blackElo)
        {
            string[] uciMoves = movesData.Select(m => m.Uci).ToArray();
            string[] openingMoves = movesData.Select(m => m.Opening).ToArray();

            List<MoveEvaluationDto> classifiedMoves = new List<MoveEvaluationDto>();

            double whiteAccuracySum = 0; int whiteMovesCount = 0;
            double blackAccuracySum = 0; int blackMovesCount = 0;

            using (StockfishEngine stockfish = new StockfishEngine(_stockfishPath))
            {
                stockfish.Start();

                try
                {
                    for (int i = 0; i < uciMoves.Length; i++)
                    {
                        // Send progress update to client
                        int progressPercentage = (int)Math.Round(((double)i / uciMoves.Length) * 100);
                        await _hubContext.Clients.All.SendAsync("AnalysisProgress", analysisId, progressPercentage, uciMoves[i]);

                        // Analyze the position before the move
                        string[] basePositionPath = uciMoves[..i];
                        string[] actualMovesPath = uciMoves[..(i + 1)];

                        // Get evaluations for the best positions
                        var basePositionEvals = await stockfish.FindBestMovesAsync_UCI(basePositionPath, _defaultDepth, 2);
                        
                        string[] bestPositionPath = basePositionPath.Append(basePositionEvals.Count > 0 ? basePositionEvals[0].BestMove : "").ToArray();
                        var bestMoveEval = await stockfish.FindBestMovesAsync_UCI(bestPositionPath, _defaultDepth, 1);
                        
                        string[] secondBestPostionPath = basePositionPath.Append(basePositionEvals.Count > 1 ? basePositionEvals[1].BestMove : "").ToArray();
                        var secondBestMoveEval = await stockfish.FindBestMovesAsync_UCI(secondBestPostionPath, _defaultDepth, 1);

                        double bestWinRate = 50.0;
                        double secondBestWinRate = 50.0;
                        int bestMoveScore = 0;
                        string bestMoveUci = "N/A";
                        if (bestMoveEval.Count > 0)
                        {
                            bestMoveScore = -bestMoveEval[0].Centipawns;
                            bestWinRate = CalculateWinRateEvaluation(bestMoveScore);
                            bestMoveUci = basePositionEvals[0].BestMove;
                        }
                        if (secondBestMoveEval.Count > 0)
                        {
                            int secondBestMoveScore = -secondBestMoveEval[0].Centipawns;
                            secondBestWinRate = CalculateWinRateEvaluation(secondBestMoveScore);
                        }
                        else
                        {
                            secondBestWinRate = bestWinRate;
                        }

                        // Get evaluations for the position after the move
                        List<EngineMove> actualMoveEvals;
                        if (uciMoves[i] == bestMoveUci)
                        {
                            actualMoveEvals = bestMoveEval;
                        }
                        else
                        {
                            actualMoveEvals = await stockfish.FindBestMovesAsync_UCI(actualMovesPath, _defaultDepth, 1);
                        }

                        double currentWinRate = 50.0;
                        int movesScore = 0;

                        if (actualMoveEvals.Count > 0)
                        {
                            movesScore = -actualMoveEvals[0].Centipawns;
                            currentWinRate = CalculateWinRateEvaluation(movesScore);
                        }

                        if (currentWinRate > bestWinRate)
                        {
                            bestWinRate = currentWinRate;
                        }

                        // Calculate differences and classifications
                        int cpDiff = bestMoveScore - movesScore;
                        double diffBest = Math.Max(0, (bestWinRate - currentWinRate) / 100.0);
                        double diffSecondBestGap = Math.Max(0, (bestWinRate - secondBestWinRate) / 100.0);

                        string classification;
                        double moveAccuracy;

                        string openingName = "N/A";
                        if (openingMoves[i] != null)
                            openingName = openingMoves[i];
                        if (movesData[i].IsForced)
                        {
                            classification = "Forced";
                            moveAccuracy = 100.0;
                        }
                        else if (openingName != "N/A")
                        {
                            classification = "Book";
                            moveAccuracy = 100.0;
                        }
                        else
                        {
                            classification = Classify(diffBest, diffSecondBestGap, movesData[i].IsCapture, i,classifiedMoves,bestWinRate,currentWinRate);
                            moveAccuracy = 100.0 * Math.Exp(-_accuracyPenaltyFactor * diffBest);
                        }

                        moveAccuracy = Math.Clamp(moveAccuracy, 0.0, 100.0);
                        // General evaluation
                        bool isWhiteMove = (i % 2 == 0);
                        int absoluteEvaluation = isWhiteMove ? movesScore : -movesScore;
                        if (isWhiteMove)
                        {
                            whiteAccuracySum += moveAccuracy;
                            whiteMovesCount++;
                        }
                        else
                        {
                            blackAccuracySum += moveAccuracy;
                            blackMovesCount++;
                        }

                        classifiedMoves.Add(new MoveEvaluationDto
                        {
                            MoveUci = uciMoves[i],
                            BestMove = bestMoveUci,
                            Classification = classification,
                            OpeningName = openingName,
                            WinRate = currentWinRate,
                            BestMoveWinRate = bestWinRate,
                            WinRateDifference = bestWinRate - currentWinRate,
                            GeneralEvaluation = absoluteEvaluation,
                            CentipawnsDifference = cpDiff,
                            MoveAccuracy = moveAccuracy
                        });

                        
                    }

                    // Final progress update to client
                    await _hubContext.Clients.All.SendAsync("AnalysisProgress", analysisId, 100, "Done");

                    double finalWhiteAccuracy = whiteMovesCount > 0 ? (whiteAccuracySum / whiteMovesCount) : 0;
                    double finalBlackAccuracy = blackMovesCount > 0 ? (blackAccuracySum / blackMovesCount) : 0;
                    finalWhiteAccuracy = Math.Round(finalWhiteAccuracy, 2);
                    finalBlackAccuracy = Math.Round(finalBlackAccuracy, 2);

                    int estimatedWhiteElo = EstimateElo(finalWhiteAccuracy, whiteElo);
                    int estimatedBlackElo = EstimateElo(finalBlackAccuracy, blackElo);

                    AnalysisResultDto analysisResult = new AnalysisResultDto
                    {
                        WhiteAccuracy = finalWhiteAccuracy,
                        BlackAccuracy = finalBlackAccuracy,
                        WhiteEstimatedElo = estimatedWhiteElo,
                        BlackEstimatedElo = estimatedBlackElo,
                        MoveEvaluations = classifiedMoves
                    };

                    return analysisResult;
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Error during game analysis: {ex.Message}");
                    throw;
                }
            }

        }
        private string Classify(double wpDrop, double secondBestGap, bool isCapture, int index, List<MoveEvaluationDto> previousMoves, double bestWinRate, double currentWinRate)
        {
            bool isCatastrophicBlunder = (wpDrop >= 0.25 && currentWinRate <= 25.0);

            if (wpDrop >= 0.10 && !isCatastrophicBlunder)
            {
                if (bestWinRate > 65.0 && currentWinRate <= 55.0)
                    return "Miss";
                bool opponentRecentlyBlundered = false;

                if (index >= 1 && (previousMoves[index - 1].Classification == "Blunder"))
                    opponentRecentlyBlundered = true;

                if (index >= 3 && (previousMoves[index - 3].Classification == "Blunder"))
                    opponentRecentlyBlundered = true;

                if (opponentRecentlyBlundered && bestWinRate >= 40.0)
                    return "Miss";

                if (secondBestGap >= 0.15 && bestWinRate >= 40.0)
                    return "Miss";
            }
            if (wpDrop <= 0.001) return ((secondBestGap > 0.10 && !isCapture) || secondBestGap > 0.7) ? "Great" : "Best";
            if (wpDrop <= 0.02) return ((secondBestGap > 0.10 && !isCapture) || secondBestGap > 0.7) ? "Great" : "Excellent";
            if (wpDrop <= 0.05) return ((secondBestGap > 0.10 && !isCapture) || secondBestGap > 0.7) ? "Great" : "Good";
            if (wpDrop <= 0.10) return "Inaccuracy";
            if (wpDrop <= 0.25) return "Mistake";
            return "Blunder";
        }

        private double CalculateWinRateEvaluation(int cp)
        {
            double winRate = 50 + 50 * ((2 / (1 + Math.Exp(-0.00368208 * cp))) - 1);
            return Math.Clamp(winRate, 0.0, 100.0);
        }
   
        
        private int EstimateElo(double accuracy, int elo)
        {
            //numbers from linear regression
            int rawEstimatedElo = (int)((32.651* accuracy) + (0.5291 * (double)elo) - 1716.6579);
            int roundedElo = (rawEstimatedElo / 25) * 25;
            return roundedElo;

        }
    }
}

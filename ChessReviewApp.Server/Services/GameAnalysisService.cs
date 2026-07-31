using ChessReviewApp.Server.Models;
using Microsoft.AspNetCore.SignalR;
using ChessReviewApp.Server.Hubs;
using System.Threading.Tasks;
using System.Collections.Generic;
using System;
using System.Linq;
using System.Diagnostics;
using ChessReviewApp.Database;
using Microsoft.EntityFrameworkCore;


namespace ChessReviewApp.Server.Services
{
    public class GameAnalysisService
    {
        private readonly IHubContext<ChessHub> _hubContext;
        private readonly string _stockfishPath;
        private readonly int _defaultDepth;
        private readonly double _accuracyPenaltyFactor;
        private readonly AppDbContext _context;
        public GameAnalysisService(IHubContext<ChessHub> hubContext, IConfiguration configuration, AppDbContext context)
        {
            _hubContext = hubContext;
            _stockfishPath = configuration["ChessSettings:StockfishPath"] 
                ?? throw new InvalidOperationException("Stockfish path is not configured.");
            _defaultDepth = int.Parse(configuration["ChessSettings:DefaultDepth"] ?? "16");
            _accuracyPenaltyFactor = double.Parse(configuration["ChessSettings:AccuracyPenaltyFactor"] ?? "16");
            _context = context;
        }

        public async Task<AnalysisResultDto> AnalyzeGameAsync(MoveData[] movesData, string gameUUID, string analysisId, int whiteElo, int blackElo)
        {
            // Check the database to see if this game has already been analyzed
            Guid parsedGameId = Guid.Parse(gameUUID);
            var existingGame = await _context.GameAnalyses
                .Include(g => g.MoveEvaluations)
                .FirstOrDefaultAsync(g => g.Id == parsedGameId);

            if (existingGame != null)
            {
                await _hubContext.Clients.All.SendAsync("AnalysisProgress", analysisId, 100, "Loaded from DB");

                return new AnalysisResultDto
                {
                    WhiteAccuracy = existingGame.WhiteAccuracy,
                    BlackAccuracy = existingGame.BlackAccuracy,
                    WhiteEstimatedElo = existingGame.WhiteEstimatedElo,
                    BlackEstimatedElo = existingGame.BlackEstimatedElo,
                    MoveEvaluations = existingGame.MoveEvaluations.OrderBy(m => m.MoveNumber).Select(m => ToDto(m)).ToList()
                };
            }

            string[] uciMoves = movesData.Select(m => m.Uci).ToArray();
            string?[] openingMoves = movesData.Select(m => m.Opening).ToArray();

            List<MoveEvaluationDto> classifiedMoves = new List<MoveEvaluationDto>();
            List<DetailedMoveEvaluationDto> DetailedClassifiedMoves = new List<DetailedMoveEvaluationDto>();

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
                        int secondBestMoveScore = 0;
                        string bestMoveUci = "N/A";
                        if (bestMoveEval.Count > 0)
                        {
                            bestMoveScore = -bestMoveEval[0].Centipawns;
                            bestWinRate = CalculateWinRateEvaluation(bestMoveScore);
                            bestMoveUci = basePositionEvals[0].BestMove;
                        }
                        if (secondBestMoveEval.Count > 0)
                        { 
                            secondBestMoveScore = -secondBestMoveEval[0].Centipawns;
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
                        int mateIn = 0;
                        if (actualMoveEvals.Count > 0)
                        {
                            mateIn = actualMoveEvals[0].MateIn;
                            movesScore = -actualMoveEvals[0].Centipawns;
                            currentWinRate = CalculateWinRateEvaluation(movesScore);
                        }

                        if (currentWinRate > bestWinRate)
                        {
                            bestWinRate = currentWinRate;
                        }

                        // Calculate differences and classifications
                        int cpDiff = bestMoveScore - movesScore;
                        int secondCpDiff = secondBestMoveScore - movesScore;
                        double diffBest = Math.Max(0, (bestWinRate - currentWinRate) / 100.0);
                        double diffSecondBestGap = Math.Max(0, (bestWinRate - secondBestWinRate) / 100.0);

                        string classification;
                        double moveAccuracy;

                        string openingName = openingMoves[i] ?? "N/A";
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
                            classification = Classify(diffBest, diffSecondBestGap, movesData[i].IsCapture, movesData[i].IsRecapture, i,DetailedClassifiedMoves,bestWinRate,currentWinRate);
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

                        DetailedClassifiedMoves.Add(new DetailedMoveEvaluationDto
                        {
                            MoveUci = uciMoves[i],
                            BestMove = bestMoveUci,
                            Classification = classification,
                            OpeningName = openingName,
                            Winrate = Math.Round(currentWinRate, 1),
                            BestMoveWinrate = Math.Round(bestWinRate, 1),
                            WinrateDifference = Math.Round((bestWinRate - currentWinRate), 1),
                            SecondBestMoveWinrate = Math.Round(secondBestWinRate, 1),
                            SecondWinrateDifference = Math.Round((secondBestWinRate - currentWinRate), 1),
                            BestSecondWinrateDiffrence = Math.Round((bestWinRate - secondBestWinRate), 1),
                            GeneralEvaluation = absoluteEvaluation,

                            MyEvaluation = movesScore,
                            MateIn = mateIn,
                            BestEvaluation = bestMoveScore,
                            SecondBestEvaluation = secondBestMoveScore,
                            CentipawnsDifference = cpDiff,
                            SecondCentipawnsDifference = secondCpDiff,
                            MoveAccuracy = Math.Round(moveAccuracy, 2)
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
                        MoveEvaluations = DetailedClassifiedMoves
                    };
                    // Save game to database
                    var newGameEntity = new GameAnalysis
                    {
                        Id = parsedGameId,
                        WhiteAccuracy = analysisResult.WhiteAccuracy,
                        BlackAccuracy = analysisResult.BlackAccuracy,
                        WhiteEstimatedElo = analysisResult.WhiteEstimatedElo,
                        BlackEstimatedElo = analysisResult.BlackEstimatedElo,
                        MoveEvaluations = analysisResult.MoveEvaluations.Select((dto,index) => FromDto(dto,index, parsedGameId)).ToList()
                    };
                    _context.GameAnalyses.Add(newGameEntity);
                    try
                    {
                        await _context.SaveChangesAsync();
                    }
                    catch (DbUpdateException ex)
                    {
                        Console.WriteLine($"WARNING {parsedGameId} already saved! \n {ex}");
                        _context.Entry(newGameEntity).State = EntityState.Detached;
                    }
                    return analysisResult;
                }
                catch (Exception ex)
                {
                    Console.WriteLine($"Error during game analysis: {ex.Message}");
                    throw;
                }
            }

        }
        private string Classify(double wpDrop, double secondBestGap, bool isCapture, bool isRecapture, int index, List<DetailedMoveEvaluationDto> previousMoves, double bestWinRate, double currentWinRate)
        {
            if (wpDrop >= 0.10)
            {
                if(bestWinRate == 100)
                {
                    return "Miss";
                }
                if (index >= 1 && (previousMoves[index - 1].Classification == "Blunder") && bestWinRate > previousMoves[index - 1].Winrate)
                {
                    return "Miss";
                }
                        
                if (index >= 3 && (previousMoves[index - 3].Classification == "Blunder") && bestWinRate > previousMoves[index - 3].Winrate)
                    return "Miss";

            }
            if (wpDrop <= 0.001) return ((secondBestGap > 0.05 && !isRecapture)) ? "Great" : "Best";
            if (wpDrop <= 0.016) return "Excellent";
            if (wpDrop <= 0.05) return  "Good";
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
            int rawEstimatedElo = (int)((35.887* accuracy) + (0.4976 * (double)elo) - 1953.3471);
            int roundedElo = (rawEstimatedElo / 25) * 25;
            return roundedElo;

        }
        private DetailedMoveEvaluationDto ToDto(DetailedMoveEvaluation move)
        {
            return new DetailedMoveEvaluationDto
            {
                MoveUci = move.MoveUci,
                BestMove = move.BestMove,
                Classification = move.Classification,
                OpeningName = move.OpeningName,
                Winrate = move.Winrate,
                BestMoveWinrate = move.BestMoveWinrate,
                WinrateDifference = move.WinrateDifference,
                SecondBestMoveWinrate = move.SecondBestMoveWinrate,
                SecondWinrateDifference = move.SecondWinrateDifference,
                BestSecondWinrateDiffrence = move.BestSecondWinrateDiffrence,
                GeneralEvaluation = move.GeneralEvaluation,
                MyEvaluation = move.MyEvaluation,
                MateIn = move.MateIn,
                BestEvaluation = move.BestEvaluation,
                SecondBestEvaluation = move.SecondBestEvaluation,
                CentipawnsDifference = move.CentipawnsDifference,
                SecondCentipawnsDifference = move.SecondCentipawnsDifference,
                MoveAccuracy = move.MoveAccuracy
            };
        }
        private DetailedMoveEvaluation FromDto(DetailedMoveEvaluationDto move, int index, Guid gameID)
        {
            return new DetailedMoveEvaluation
            {
                Id = Guid.NewGuid(),
                GameAnalysisId = gameID,
                MoveNumber = index,
                MoveUci = move.MoveUci,
                BestMove = move.BestMove,
                Classification = move.Classification,
                OpeningName = move.OpeningName,
                Winrate = move.Winrate,
                BestMoveWinrate = move.BestMoveWinrate,
                WinrateDifference = move.WinrateDifference,
                SecondBestMoveWinrate = move.SecondBestMoveWinrate,
                SecondWinrateDifference = move.SecondWinrateDifference,
                BestSecondWinrateDiffrence = move.BestSecondWinrateDiffrence,
                GeneralEvaluation = move.GeneralEvaluation,
                MyEvaluation = move.MyEvaluation,
                MateIn = move.MateIn,
                BestEvaluation = move.BestEvaluation,
                SecondBestEvaluation = move.SecondBestEvaluation,
                CentipawnsDifference = move.CentipawnsDifference,
                SecondCentipawnsDifference = move.SecondCentipawnsDifference,
                MoveAccuracy = move.MoveAccuracy
            };
        }
    }
}

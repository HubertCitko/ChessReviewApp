using ChessReviewApp.Server.Models;
using System.Text.Json;
using System.Text.RegularExpressions;
using Chess;
using System.Linq;

namespace ChessReviewApp.Server.Services.Interface
{
    public class GameAnalysisForBotService
    {
        private readonly string _stockfishPath;
        private readonly int _defaultDepth;
        private readonly double _accuracyPenaltyFactor;
        private Dictionary<int, string> starsLookup = new Dictionary<int, string>
        {
            {0, "<:rating_star_F_00:1515756722592022549>"},
            {1, "<:rating_star_F_01:1515756760302882867>"},
            {2, "<:rating_star_F_02:1515756788320829451>"},
            {3, "<:rating_star_F_03:1515756818503303168>"},
            {4, "<:rating_star_F_04:1515756853915680929>"},
            {5, "<:rating_star_F_05:1515756901848055940>"},
            {6, "<:rating_star_F_06:1515756942889586719>"},
            {7, "<:rating_star_F_07:1515756969888059443>"},
            {8, "<:rating_star_F_08:1515757039178092787>"},
            {9, "<:rating_star_F_09:1515756998786809948>"},
            {10, "<:rating_star_F_10:1515757069955764244>"}
        };

        public GameAnalysisForBotService(IConfiguration configuration)
        {
            _stockfishPath = configuration["ChessSettings:StockfishPath"]
                ?? throw new InvalidOperationException("Stockfish path is not configured.");
            _defaultDepth = int.Parse(configuration["ChessSettings:DefaultDepth"] ?? "16");
            _accuracyPenaltyFactor = double.Parse(configuration["ChessSettings:AccuracyPenaltyFactor"] ?? "16");
        }

        public List<string> ExtractSanMoves(string pgn)
        {
            string noHeaders = Regex.Replace(pgn, @"\[.*?\]", "");
            string noComments = Regex.Replace(noHeaders, @"\{.*?\}", "");
            string noMoveNumbers = Regex.Replace(noComments, @"\d+\.+", "");
            string noResults = Regex.Replace(noMoveNumbers, @"1-0|0-1|1/2-1/2|\*", "");

            var sanMoves = noResults.Split(new[] { ' ', '\r', '\n', '\t' }, StringSplitOptions.RemoveEmptyEntries);
            return sanMoves.ToList();
        }

        public List<string> ConvertSanToUci(List<string> sanMoves)
        {
            var board = new ChessBoard();
            var uciMoves = new List<string>();

            foreach (var sanMove in sanMoves)
            {
                bool isValidMove = board.Move(sanMove);
                if (!isValidMove) continue;

                var move = board.ExecutedMoves.Last();
                string uci = $"{move.OriginalPosition.ToString().ToLower()}{move.NewPosition.ToString().ToLower()}";

                if (sanMove.Contains('='))
                {
                    char promotionPiece = sanMove.Split('=')[1][0];
                    uci += promotionPiece.ToString().ToLower();
                }

                uciMoves.Add(uci);
            }

            return uciMoves;
        }

        public async Task<AnalysisResultForBotDto> AnalyzeGameAsync(string chessUsername, string pgn, JsonElement whiteData, JsonElement blackData)
        {
            string whiteUsername = whiteData.GetProperty("username").GetString() ?? "";
            string whiteResult = whiteData.GetProperty("result").GetString() ?? "win";
            int whiteRating = whiteData.TryGetProperty("rating", out var wRating) ? wRating.GetInt32() : 1500;

            string blackUsername = blackData.GetProperty("username").GetString() ?? "";
            string blackResult = blackData.GetProperty("result").GetString() ?? "win";
            int blackRating = blackData.TryGetProperty("rating", out var bRating) ? bRating.GetInt32() : 1500;

            bool isWhite = string.Equals(chessUsername, whiteUsername, StringComparison.OrdinalIgnoreCase);

            string gameStatus = "draw";
            if (isWhite && whiteResult == "win") gameStatus = "win";
            else if (isWhite && blackResult == "win") gameStatus = "lose";
            else if (!isWhite && whiteResult == "win") gameStatus = "lose";
            else if (!isWhite && blackResult == "win") gameStatus = "win";

            var resultDto = new AnalysisResultForBotDto
            {
                opponent = isWhite ? blackUsername : whiteUsername,
                gameStatus = gameStatus,
                myElo = isWhite ? whiteRating : blackRating,
                opponentElo = isWhite ? blackRating : whiteRating
            };

            var sanMoves = ExtractSanMoves(pgn);
            var uciMoves = ConvertSanToUci(sanMoves).ToArray();

            double myAccuracySum = 0; int myMovesCount = 0;
            double oppAccuracySum = 0; int oppMovesCount = 0;

            var previousClassifications = new List<string>();

            using (var stockfish = new StockfishEngine(_stockfishPath))
            {
                stockfish.Start();

                for (int i = 0; i < uciMoves.Length; i++)
                {
                    Console.WriteLine(i.ToString() + " / " + uciMoves.Length.ToString());
                    bool isWhiteMove = (i % 2 == 0);
                    bool isMyMove = (isWhite && isWhiteMove) || (!isWhite && !isWhiteMove);
                    bool isCapture = sanMoves[i].Contains("x");

                    string[] basePositionPath = uciMoves[..i];
                    string[] actualMovesPath = uciMoves[..(i + 1)];

                    var basePositionEvals = await stockfish.FindBestMovesAsync_UCI(basePositionPath, _defaultDepth, 2);

                    string bestMoveUci = basePositionEvals.Count > 0 ? basePositionEvals[0].BestMove : "";
                    var bestMoveEval = await stockfish.FindBestMovesAsync_UCI(basePositionPath.Append(bestMoveUci).ToArray(), _defaultDepth, 1);

                    string secondBestMoveUci = basePositionEvals.Count > 1 ? basePositionEvals[1].BestMove : "";
                    var secondBestMoveEval = await stockfish.FindBestMovesAsync_UCI(basePositionPath.Append(secondBestMoveUci).ToArray(), _defaultDepth, 1);

                    double bestWinRate = 50.0;
                    double secondBestWinRate = 50.0;
                    int bestMoveScore = 0;
                    int secondBestMoveScore = 0;

                    if (bestMoveEval.Count > 0)
                    {
                        bestMoveScore = -bestMoveEval[0].Centipawns;
                        bestWinRate = CalculateWinRateEvaluation(bestMoveScore);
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

                    var actualMoveEvals = (uciMoves[i] == bestMoveUci)
                        ? bestMoveEval
                        : await stockfish.FindBestMovesAsync_UCI(actualMovesPath, _defaultDepth, 1);

                    double currentWinRate = 50.0;
                    int movesScore = 0;

                    if (actualMoveEvals.Count > 0)
                    {
                        movesScore = -actualMoveEvals[0].Centipawns;
                        currentWinRate = CalculateWinRateEvaluation(movesScore);
                    }

                    if (currentWinRate > bestWinRate) bestWinRate = currentWinRate;

                    double diffBest = Math.Max(0, (bestWinRate - currentWinRate) / 100.0);
                    double diffSecondBestGap = Math.Max(0, (bestWinRate - secondBestWinRate) / 100.0);

                    string classification = Classify(diffBest, diffSecondBestGap, isCapture, false, i, previousClassifications, bestWinRate, currentWinRate);
                    previousClassifications.Add(classification);

                    double moveAccuracy = 100.0 * Math.Exp(-_accuracyPenaltyFactor * diffBest);
                    moveAccuracy = Math.Clamp(moveAccuracy, 0.0, 100.0);

                    if (isMyMove)
                    {
                        myAccuracySum += moveAccuracy;
                        myMovesCount++;

                        string key = classification.ToLower();
                        if (resultDto.movesClassification.ContainsKey(key))
                        {
                            resultDto.movesClassification[key]++;
                        }

                        if (key == "inaccuracy" || key == "mistake" || key == "blunder" || key == "miss")
                        {
                            resultDto.myMistakes++;
                        }
                    }
                    else
                    {
                        oppAccuracySum += moveAccuracy;
                        oppMovesCount++;

                        string key = classification.ToLower();
                        if (key == "inaccuracy" || key == "mistake" || key == "blunder" || key == "miss")
                        {
                            resultDto.opponentMistakes++;
                        }
                    }
                }
            }

            float finalMyAccuracy = myMovesCount > 0 ? (float)Math.Round(myAccuracySum / myMovesCount, 2) : 0;
            float finalOppAccuracy = oppMovesCount > 0 ? (float)Math.Round(oppAccuracySum / oppMovesCount, 2) : 0;

            resultDto.myAccuracy = finalMyAccuracy;
            resultDto.opponentAccuracy = finalOppAccuracy;

            resultDto.myElo = EstimateElo(finalMyAccuracy, resultDto.myElo);
            resultDto.opponentElo = EstimateElo(finalOppAccuracy, resultDto.opponentElo);

            int totalStates = (int)Math.Round((finalMyAccuracy / 100f) * 50f);

            resultDto.fullStars = totalStates / 10;
            int remainderState = totalStates % 10;

            if (resultDto.fullStars >= 5)
            {
                resultDto.fullStars = 5;
                resultDto.lastStar = "";
                resultDto.emptyStars = 0;
            }
            else
            {
                // Assign the exact fractional emoji from the dictionary
                resultDto.lastStar = remainderState > 0 ? starsLookup[remainderState] : "";

                // Subtract the full stars and the 1 slot taken by the fractional star
                resultDto.emptyStars = 5 - resultDto.fullStars - (remainderState > 0 ? 1 : 0);
            }
            return resultDto;
        }

        private string Classify(double wpDrop, double secondBestGap, bool isCapture, bool isRecapture, int index, List<string> previousMoves, double bestWinRate, double currentWinRate)
        {
            if (wpDrop >= 0.10)
            {
                if (bestWinRate == 100) return "Miss";

                if (index >= 1 && previousMoves[index - 1] == "Blunder" && bestWinRate > currentWinRate)
                    return "Miss";
                if (index >= 3 && previousMoves[index - 3] == "Blunder" && bestWinRate > currentWinRate)
                    return "Miss";
            }

            if (wpDrop <= 0.001) return (secondBestGap > 0.05 && !isRecapture) ? "Great" : "Best";
            if (wpDrop <= 0.016) return "Excellent";
            if (wpDrop <= 0.05) return "Good";
            if (wpDrop <= 0.10) return "Inaccuracy";
            if (wpDrop <= 0.25) return "Mistake";

            return "Blunder";
        }

        private double CalculateWinRateEvaluation(int cp)
        {
            double winRate = 50 + 50 * ((2 / (1 + Math.Exp(-0.00368208 * cp))) - 1);
            return Math.Clamp(winRate, 0.0, 100.0);
        }

        private int EstimateElo(double accuracy, int currentElo)
        {
            int rawEstimatedElo = (int)((35.887 * accuracy) + (0.4976 * currentElo) - 1953.3471);
            return Math.Max(100, (rawEstimatedElo / 25) * 25); // Ensure Elo doesn't dip below realistic minimums
        }
    }
}
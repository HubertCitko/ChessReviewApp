using Microsoft.AspNetCore.Mvc;
using ChessReviewApp.Server.Models;
using ChessReviewApp.Server.Services;
namespace ChessReviewApp.Server.Controllers
{
    [ApiController]
    [Route("[controller]")]
    public class WeatherForecastController : ControllerBase
    {
        private static readonly string[] Summaries =
        [
            "Freezing", "Bracing", "Chilly", "Cool", "Mild", "Warm", "Balmy", "Hot", "Sweltering", "Scorching"
        ];
        private string[] movesUCI = ["d2d3", "e7e5", "e2e4", "d7d5", "g1f3", "d5e4", "f3e5", "f7f6", "e5f7","e8f7","d3e4","d8d1", "e1d1","g8h6", "f1c4", "c8e6", "c4d3", "h6g4", "f2f3","g4f2","d1d2", "f2h1", "d2c3","b8c6","d3b5","f8b4","c3d3","h1f2","d3e3","b4c5","e3f4","g7g5","f4g3","f2d1","b5c6","c5d6"];

        [HttpGet(Name = "GetWeatherForecast")]
        public async Task<IEnumerable<Object>> Get()
        {
            StockfishEngine stockfish = new StockfishEngine(@"C:\\Users\\Hubert\\Desktop\\stockfish-windows-x86-64-avx2\\stockfish\\stockfish-windows-x86-64-avx2.exe");
            stockfish.Start();
            List<Object> engineMoves = new List<Object>();
            List<EngineMove> moves = await stockfish.FindBestMovesAsync_UCI([""], 16, 3);
            List<EngineMove> bestmoves;
            string bestMove = moves[0].BestMove;

            for (int i = 0; i < movesUCI.Length; i++)
            {
                // 1. Zapamiętaj, jaki był najlepszy ruch dla AKTUALNEGO gracza w tej turze
                string actualBestMoveForThisTurn = bestMove;

                string[] newArray = movesUCI[..(i + 1)];
                moves = await stockfish.FindBestMovesAsync_UCI(newArray, 16, 1);

                newArray = movesUCI[..i].Append(bestMove).ToArray();
                bestmoves = await stockfish.FindBestMovesAsync_UCI(newArray, 16, 1);

                // Tutaj nadpisujesz bestMove pod KROK NASTĘPNY (odpowiedź przeciwnika)
                bestMove = moves[0].BestMove;

                double currentWinRate = 0.0;
                double bestWinRate = 0.0;
                int movesScore = 0, bestMovesScore = 0;

                if (moves.Count > 0)
                {
                    currentWinRate = CalculateWinRateEvaluation(-moves[0].Centipawns);
                    movesScore = moves[0].Centipawns;
                }
                if (bestmoves.Count > 0)
                {
                    bestWinRate = CalculateWinRateEvaluation(-bestmoves[0].Centipawns);
                    bestMovesScore = bestmoves[0].Centipawns;

                    // Zabezpieczenie przed opisaną wcześniej niestabilnością silnika:
                    if (bestWinRate < currentWinRate)
                    {
                        bestWinRate = currentWinRate;
                    }
                }

                int generalEval = (i % 2 == 0) ? -movesScore : movesScore;
                int generalBestEval = (i % 2 == 0) ? -bestMovesScore : bestMovesScore;
                double diff = (Math.Round((bestWinRate - currentWinRate), 7) / 100.0);
                engineMoves.Add(
                    new
                    {
                        move = movesUCI[i],
                        bestMove = actualBestMoveForThisTurn, // <- TUTAJ przekazujesz poprawny ruch!
                        evalAfterMove = movesScore.ToString() + " ( " + generalEval.ToString() + " )",
                        bestEvalAfterMove = bestMovesScore.ToString() + " ( " + generalBestEval.ToString() + " )",
                        winRate = Math.Round(currentWinRate, 7),
                        winRateBest = Math.Round(bestWinRate, 7),
                        bestMinusYours = Math.Round((bestWinRate - currentWinRate), 7),
                        yoursMinusBest = Math.Round((currentWinRate - bestWinRate), 7),
                        classification = ClassifyMove(diff)
                    }
                );
            }
            stockfish.Dispose();
            return engineMoves;
        }
        private string ClassifyMove(double wpDrop)
        {
            if (wpDrop <= 0.008) return "Best";
            if (wpDrop <= 0.03) return "Excellent";
            if (wpDrop <= 0.06) return "Good";
            if (wpDrop <= 0.1) return "Inaccuracy";
            if (wpDrop <= 0.2) return "Mistake";
            return "Blunder";
        }
        private double CalculateWinRateEvaluation(int cp)
        {

            double winRate = 50 + 50 * ((2 / (1 + Math.Exp(-0.00368208 * cp))) - 1);

            return (float)Math.Clamp(winRate, 0.0, 100.0);
        }
    }
}

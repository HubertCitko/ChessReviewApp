namespace ChessReviewApp.Server.Models
{
    public class AnalysisResultForBotDto
    {
        public string opponent { get; set; } = String.Empty;
        public string gameStatus { get; set; } = "draw";
        public Dictionary<string, int> movesClassification { get; set; } = new Dictionary<string, int>
{
            { "great", 0 },
            { "best", 0 },
            { "excellent", 0 },
            { "good", 0 },
            { "inaccuracy", 0 },
            { "mistake", 0 },
            { "blunder", 0 },
            { "miss", 0 }
        };
        public float myAccuracy { get; set; } = 0;
        public int myElo { get; set; } = 0;
        public int myMistakes { get; set; } = 0;

        public float opponentAccuracy { get; set; } = 0;
        public int opponentElo { get; set; } = 0;
        public int opponentMistakes { get; set; } = 0;

        public int fullStars { get; set; } = 1;
        public string lastStar { get; set; } = "<:rating_star_F_05:1515756901848055940>";
        public int emptyStars { get; set; } = 1;
    }
}

namespace ChessReviewApp.Server.Models
{
    public class EngineMove
    {
        public int Centipawns { get; set; }
        public int MateIn { get; set; }
        public string BestMove { get; set; } = "";
    }
}

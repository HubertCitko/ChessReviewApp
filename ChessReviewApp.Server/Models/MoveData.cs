namespace ChessReviewApp.Server.Models
{
    public class MoveData
    {
        public required string Uci { get; set; }
        public required string Fen { get; set; }
        public string? Opening { get; set; }
        public bool IsCapture { get; set; }
        public bool IsRecapture { get; set; }
        public bool IsForced { get; set; }
    }
}

namespace ChessReviewApp.Server.Models
{
    public class MoveData
    {
        public required string Uci { get; set; }
        public bool IsCapture { get; set; }
        public bool IsForced { get; set; }
    }
}

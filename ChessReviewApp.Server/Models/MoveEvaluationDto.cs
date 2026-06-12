namespace ChessReviewApp.Server.Models
{
    public class MoveEvaluationDto
    {
        public string MoveUci { get; set; } = string.Empty;
        public string BestMove { get; set; } = string.Empty;
        public string Classification { get; set; } = string.Empty;
        public string OpeningName { get; set; } = string.Empty;
        public double WinRate { get; set; }
        public double BestMoveWinRate { get; set; }
        public double WinRateDifference { get; set; }
        public int GeneralEvaluation { get; set; }
        public int CentipawnsDifference { get; set; }
        public double MoveAccuracy { get; set; }
        

    }
}

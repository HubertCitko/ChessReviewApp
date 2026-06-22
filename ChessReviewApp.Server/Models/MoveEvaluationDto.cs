namespace ChessReviewApp.Server.Models
{
    public class MoveEvaluationDto
    {
        public string MoveUci { get; set; } = string.Empty;
        public string BestMove { get; set; } = string.Empty;
        public string Classification { get; set; } = string.Empty;
        public string OpeningName { get; set; } = string.Empty;
        public double Winrate { get; set; }
        public double BestMoveWinrate { get; set; }
        public double WinrateDifference { get; set; }
        public int GeneralEvaluation { get; set; }
        public int MateIn { get; set; }
        public int CentipawnsDifference { get; set; }
        public double MoveAccuracy { get; set; }
        

    }
}

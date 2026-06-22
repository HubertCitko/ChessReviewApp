namespace ChessReviewApp.Server.Models
{
    public class DetailedMoveEvaluationDto
    {
        public string MoveUci { get; set; } = string.Empty;
        public string BestMove { get; set; } = string.Empty;
        public string Classification { get; set; } = string.Empty;
        public string OpeningName { get; set; } = string.Empty;

        public double Winrate { get; set;  }
        public double BestMoveWinrate { get; set; }
        public double WinrateDifference { get; set; }
        public double SecondBestMoveWinrate { get; set; }
        public double SecondWinrateDifference { get; set; }
        public double BestSecondWinrateDiffrence { get; set; }


        public int GeneralEvaluation { get; set; }
        public int MyEvaluation { get; set; }
        public int MateIn { get; set; }
        public int BestEvaluation { get; set; }
        public int SecondBestEvaluation { get; set; }
        public int CentipawnsDifference { get; set; }
        public int SecondCentipawnsDifference { get; set; }

        public double MoveAccuracy { get; set; }
        

    }
}

namespace ChessReviewApp.Server.Models
{
    public class AnalysisResultDto 
    {
        public double WhiteAccuracy { get; set; }
        public double BlackAccuracy { get; set; }
        public int WhiteEstimatedElo { get; set;}
        public int BlackEstimatedElo { get; set; }
        public List<DetailedMoveEvaluationDto> MoveEvaluations { get; set; } = new List<DetailedMoveEvaluationDto>();
    }
}

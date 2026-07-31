using System.Text.Json.Serialization;

namespace ChessReviewApp.Server.Models
{
    public class AnalysisRequestDto
    {

        public string AnalysisId { get; set; } = string.Empty;
        public string GameUUID { get; set; } = string.Empty;
        public MoveData[] Moves { get; set; } = Array.Empty<MoveData>();
        public int WhiteElo { get; set; }
        public int BlackElo { get;set; }
    }
}
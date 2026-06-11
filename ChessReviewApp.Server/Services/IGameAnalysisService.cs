using ChessReviewApp.Server.Models;

namespace ChessReviewApp.Server.Services
{
    public interface IGameAnalysisService
    {
        Task<AnalysisResultDto> AnalyzeGameAsync(MoveData[] movesData, string analysisId, int whiteElo, int blackElo);
    }
}

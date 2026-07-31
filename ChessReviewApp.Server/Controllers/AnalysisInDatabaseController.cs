using ChessReviewApp.Server.Models;
using ChessReviewApp.Server.Services;
using Microsoft.AspNetCore.Mvc;

namespace ChessReviewApp.Server.Controllers
{
    [ApiController]
    [Route("api/[controller]")]
    public class AnalysisInDatabaseController : ControllerBase
    {
        private readonly GamesInDatabaseService _databaseService;
        public AnalysisInDatabaseController(GamesInDatabaseService databaseService)
        {
            _databaseService = databaseService;
        }
        [HttpPost("checkGamesInDatabase")]
        public async Task<ActionResult<object>> GamesAvalibleInDatabase([FromBody] string[] gamesUUIDs)
        {
            if (gamesUUIDs == null || gamesUUIDs.Length == 0)
            {
                return BadRequest("Invalid payload");
            }

            var analysisResult = await _databaseService.CheckAnalyzedGamesInDatabase(gamesUUIDs);

            return Ok(analysisResult);
        }
    }
}

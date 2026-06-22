using ChessReviewApp.Server.Models;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.SignalR;
using ChessReviewApp.Server.Hubs;
using System.Collections.Generic;
using System.Threading.Tasks;
using System;
using System.Linq;
using ChessReviewApp.Server.Services;

namespace ChessReviewApp.Server.Controllers
{

    [ApiController]
    [Route("api/[controller]")]
    public class GameAnalysisController : ControllerBase
    {
        private readonly IGameAnalysisService _analysisService;
        public GameAnalysisController(IGameAnalysisService analysisService)
        {
            _analysisService = analysisService;
        }

        [HttpPost("classify")]
        public async Task<ActionResult<object>> GetMovesClassification([FromBody] AnalysisRequestDto analysisRequest)
        {
            if (analysisRequest == null || analysisRequest.Moves.Length == 0)
            {
                return BadRequest("Invalid payload");
            }

            var analysisResult = await _analysisService.AnalyzeGameAsync(analysisRequest.Moves, analysisRequest.AnalysisId, analysisRequest.WhiteElo, analysisRequest.BlackElo);

            return Ok(analysisResult);
        }
    }

}
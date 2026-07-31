using ChessReviewApp.Database;
using Microsoft.EntityFrameworkCore;

namespace ChessReviewApp.Server.Services
{
    public class GamesInDatabaseService
    {
        private readonly AppDbContext _context;
        public GamesInDatabaseService(AppDbContext context)
        {
            _context = context;
        }
        public async Task<List<bool>> CheckAnalyzedGamesInDatabase(string[] gamesUUIDs)
        {
            var validGuids = gamesUUIDs
                .Select(uuid => Guid.TryParse(uuid, out var parsed) ? parsed : (Guid?)null)
                .Where(g => g.HasValue)
                .Select(g => g!.Value)
                .ToList();

            var existingIds = await _context.GameAnalyses
                .Where(g => validGuids.Contains(g.Id))
                .Select(g => g.Id)
                .ToListAsync();

            var existingHashSet = new HashSet<Guid>(existingIds);
            return gamesUUIDs
                .Select(uuid => Guid.TryParse(uuid, out var parsed) && existingHashSet.Contains(parsed))
                .ToList();
        }
    }
}

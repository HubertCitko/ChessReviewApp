using ChessReviewApp.Server.Models;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Design;
namespace ChessReviewApp.Database;
public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options)
    {

    }
    public DbSet<GameAnalysis> GameAnalyses { get; set; }
    public DbSet<DetailedMoveEvaluation> moveEvaluations { get; set; }
    
}
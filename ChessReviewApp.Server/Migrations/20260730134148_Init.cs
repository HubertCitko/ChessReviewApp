using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ChessReviewApp.Server.Migrations
{
    /// <inheritdoc />
    public partial class Init : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "GameAnalyses",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    WhiteAccuracy = table.Column<double>(type: "float", nullable: false),
                    BlackAccuracy = table.Column<double>(type: "float", nullable: false),
                    WhiteEstimatedElo = table.Column<int>(type: "int", nullable: false),
                    BlackEstimatedElo = table.Column<int>(type: "int", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_GameAnalyses", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "moveEvaluations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    GameAnalysisId = table.Column<Guid>(type: "uniqueidentifier", nullable: false),
                    MoveNumber = table.Column<int>(type: "int", nullable: false),
                    MoveUci = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    BestMove = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Classification = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    OpeningName = table.Column<string>(type: "nvarchar(max)", nullable: false),
                    Winrate = table.Column<double>(type: "float", nullable: false),
                    BestMoveWinrate = table.Column<double>(type: "float", nullable: false),
                    WinrateDifference = table.Column<double>(type: "float", nullable: false),
                    SecondBestMoveWinrate = table.Column<double>(type: "float", nullable: false),
                    SecondWinrateDifference = table.Column<double>(type: "float", nullable: false),
                    BestSecondWinrateDiffrence = table.Column<double>(type: "float", nullable: false),
                    GeneralEvaluation = table.Column<int>(type: "int", nullable: false),
                    MyEvaluation = table.Column<int>(type: "int", nullable: false),
                    MateIn = table.Column<int>(type: "int", nullable: false),
                    BestEvaluation = table.Column<int>(type: "int", nullable: false),
                    SecondBestEvaluation = table.Column<int>(type: "int", nullable: false),
                    CentipawnsDifference = table.Column<int>(type: "int", nullable: false),
                    SecondCentipawnsDifference = table.Column<int>(type: "int", nullable: false),
                    MoveAccuracy = table.Column<double>(type: "float", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_moveEvaluations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_moveEvaluations_GameAnalyses_GameAnalysisId",
                        column: x => x.GameAnalysisId,
                        principalTable: "GameAnalyses",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateIndex(
                name: "IX_moveEvaluations_GameAnalysisId",
                table: "moveEvaluations",
                column: "GameAnalysisId");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "moveEvaluations");

            migrationBuilder.DropTable(
                name: "GameAnalyses");
        }
    }
}

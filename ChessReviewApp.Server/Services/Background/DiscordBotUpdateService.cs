using ChessReviewApp.Server.Models;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Options;
using System.Net.Http.Json;
using System.Text.Json;
using ChessReviewApp.Server.Services.Interface;
using System.Text.Json.Serialization;
using static System.Runtime.InteropServices.JavaScript.JSType;


namespace ChessReviewApp.Server.Services.Background
{
    public class ChessGamesResponse
    {
        [JsonPropertyName("games")]
        public List<ChessGamee> Games { get; set; } = new();
    }

    public class ChessGamee
    {
        [JsonPropertyName("end_time")]
        public long EndTime { get; set; }

        [JsonPropertyName("url")]
        public string Url { get; set; } = "";

        [JsonPropertyName("pgn")]
        public string Pgn { get; set; } = "";

        [JsonPropertyName("white")]
        public JsonElement White { get; set; }

        [JsonPropertyName("black")]
        public JsonElement Black { get; set; }
    }

    public class DiscordBotOptions { public DateTime LastGame { get; set; } }
    public class UserConfig { public string Name { get; set; } = ""; public string ChessName { get; set; } = ""; public string DiscordId { get; set; } = ""; }
    public class DiscordConfig { public string Token { get; set; } = ""; public List<UserConfig> Users { get; set; } = new(); }


    public class DiscordBotUpdateService : BackgroundService
    {
        private readonly Dictionary<string, DateTime> _userLastGames = new();
        private readonly List<UserConfig> _users;
        private readonly HttpClient _httpClient;
        private readonly IServiceScopeFactory _scopeFactory;
        public DiscordBotUpdateService(
            IOptions<DiscordBotOptions> options,
            IOptions<DiscordConfig> discordOptions,
            IServiceScopeFactory scopeFactory)
        {
            var discordConfig = discordOptions.Value;
            _users = discordConfig.Users ?? new List<UserConfig>();
            var globalLastGame = options.Value.LastGame;

            foreach (var user in _users)
            {
                _userLastGames[user.ChessName] = globalLastGame;
            }

            _httpClient = new HttpClient();
            _httpClient.DefaultRequestHeaders.Add("User-Agent", "ChessReviewApp/1.0");
            _scopeFactory = scopeFactory;
        }

        protected override async Task ExecuteAsync(CancellationToken stoppingToken)
        {
            await StartBot();
            while (!stoppingToken.IsCancellationRequested)
            {
                foreach (var user in _users)
                {
                    if (string.IsNullOrWhiteSpace(user.ChessName)) continue;

                    await CheckNewGamesForUser(user);
                    await Task.Delay(TimeSpan.FromSeconds(1), stoppingToken);
                }
                await Task.Delay(TimeSpan.FromSeconds(10), stoppingToken);
            }
        }
        private async Task StartBot()
        {
            try
            {
                var response = await _httpClient.PostAsync("http://localhost:3000/start-bot", null);

                if (response.IsSuccessStatusCode)
                {
                    Console.WriteLine("Started bot sucessfully!");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error while starting bot: {ex.Message}");
            }
        }
        private int GetStat(AnalysisResultForBotDto data, string key)
        {
            return data.movesClassification.TryGetValue(key, out var value) ? value : 0;
        }
        private string WriteStarGrade(AnalysisResultForBotDto data)
        {
            string answer = "# ";
            for(int i =0; i< data.fullStars;i++)
            {
                answer += "<:rating_star_F_10:1515757069955764244>";
            }
            answer += data.lastStar;
            for (int i = 0; i < data.emptyStars; i++)
            {
                answer += "<:rating_star_F_00:1515756722592022549>";
            }
            return answer;
        }
        private async Task SendDirectMessageAsync(string discordId, UserConfig user, string url, AnalysisResultForBotDto data)
        {
            if (string.IsNullOrWhiteSpace(discordId)) return;

            try
            {
                var payload = new
                {
                    discordId = discordId,
                    message = $"## Cześć **{user.Name}**! ♟️\r\n### Wykryłem nową grę na twoim koncie {user.ChessName}",
                    embeds = new object[]
                    {
                        new
                        {
                            author = new
                            {
                                name = $"{user.ChessName} vs {data.opponent}",
                                url = url
                            },
                            title = "Moves                            ",
                            description =
                            $"""
                            # <:great:1515752039362334810>**{GetStat(data, "great")}**‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ <:inacuracy:1515751685320872086>**{GetStat(data, "inaccuracy")}**
                            # ‎ <:best:1515751953177513984>**{GetStat(data, "best")}**‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ <:mistake:1515751649187205343>**{GetStat(data, "mistake")}**
                            # ‎ <:excellent:1515751908759834806>**{GetStat(data, "excellent")}**‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ <:blunder:1515752112900804821>**{GetStat(data, "blunder")}**
                            # ‎ <:good:1515751996953723143>**{GetStat(data, "good")}**‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ ‎ <:miss:1515751666387910697>**{GetStat(data, "miss")}**
                            """,
                        },
                        new
                        {
                            title = "Dodatkowe statystyki",
                            fields = new object[]
                            {
                                new
                                {
                                    name = "Ty",
                                    value = $"\r\n **Accuracy :**  ```{data.myAccuracy}```\r\n **Estimated Elo :** ```{data.myElo}```\r\n **Mistakes : ** ```{data.myMistakes}```\r\n",
                                },
                                new
                                {
                                    name = "Przeciwnik",
                                    value = $"\r\n **Accuracy :**  `{data.opponentAccuracy}`\r\n **Estimated Elo :** `{data.opponentElo}`\r\n **Mistakes : ** `{data.opponentMistakes}`\r\n",
                                    inline = true
                                }
                            }
                        },
                        new
                        {
                            title = "Ocena",
                            description = WriteStarGrade(data)
                        }
                    }
                };

                var response = await _httpClient.PostAsJsonAsync("http://localhost:3000/send-dm", payload);

                if (!response.IsSuccessStatusCode)
                {
                    Console.WriteLine($"ERROR: {response.StatusCode}");
                }
            }
            catch (Exception ex)
            {
                Console.WriteLine($"ERROR: {ex.Message}");
            }
        }
        private async Task CheckNewGamesForUser(UserConfig user)
        {
            var lastGameTime = _userLastGames[user.ChessName];

            string year = lastGameTime.Year.ToString("D4");
            string month = lastGameTime.Month.ToString("D2");

            string url = $"https://api.chess.com/pub/player/{user.ChessName.ToLower()}/games/{year}/{month}";
            try
            {
                var response = await _httpClient.GetFromJsonAsync<ChessGamesResponse>(url);
                if (response?.Games != null)
                {
   
                    var newGames = response.Games
                        .Where(g => DateTimeOffset.FromUnixTimeSeconds(g.EndTime).UtcDateTime > lastGameTime)
                        .OrderBy(g => g.EndTime) 
                        .ToList();

                    if (newGames.Any())
                    {
                        using var scope = _scopeFactory.CreateScope();
                        var analysisService = scope.ServiceProvider.GetRequiredService<GameAnalysisForBotService>();
                        foreach (var game in newGames)
                        {
                            var gameDate = DateTimeOffset.FromUnixTimeSeconds(game.EndTime).UtcDateTime;
                            Console.WriteLine($"- Data: {gameDate}, Link: {game.Url}");
                            Console.WriteLine("Analizuję grę w tle...");

                            var analysisData = await analysisService.AnalyzeGameAsync(
                                user.ChessName,
                                game.Pgn,
                                game.White,
                                game.Black);
                            Console.WriteLine("Koniec analizy..");
                            await SendDirectMessageAsync(user.DiscordId, user, game.Url, analysisData);
                        }

                        var mostRecentGame = newGames.Last();
                        _userLastGames[user.ChessName] = DateTimeOffset.FromUnixTimeSeconds(mostRecentGame.EndTime).UtcDateTime;
                    }
                }

            }
            catch (HttpRequestException ex)
            {
                Console.WriteLine($"Error:  {user.ChessName}: {ex.Message}");
            }
            catch (Exception ex)
            {
                Console.WriteLine($"Error: {user.ChessName}: {ex.Message}");
            }

        }
    }
}
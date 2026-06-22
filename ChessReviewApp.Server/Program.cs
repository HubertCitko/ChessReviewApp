using ChessReviewApp.Server.Hubs;
using ChessReviewApp.Server.Services;
using ChessReviewApp.Server.Services.Interface;
using ChessReviewApp.Server.Services.Background;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);
builder.Configuration
    .AddJsonFile("appsettings.json", optional: false)
    .AddJsonFile("secrets.json", optional: true);

builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowReactApp", policy =>
    {
        policy.WithOrigins("http://localhost:5173", "https://localhost:5173")
              .AllowAnyHeader()
              .AllowAnyMethod()
              .AllowCredentials(); //
    });
});

builder.Services.AddScoped<IGameAnalysisService, GameAnalysisService>();
builder.Services.AddScoped<GameAnalysisForBotService>();
builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddSignalR();

builder.Services.Configure<DiscordBotOptions>(options =>
{
    options.LastGame = DateTime.UtcNow;
});
builder.Services.Configure<DiscordConfig>(builder.Configuration.GetSection("Discord"));
builder.Services.AddHostedService<DiscordBotUpdateService>();
var app = builder.Build();

app.UseDefaultFiles();
app.MapStaticAssets();

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
    app.MapScalarApiReference();
}

app.UseHttpsRedirection();

app.UseCors("AllowReactApp");

app.UseAuthorization();

app.MapControllers();

app.MapHub<ChessHub>("/chesshub");

app.MapFallbackToFile("/index.html");

app.Run();
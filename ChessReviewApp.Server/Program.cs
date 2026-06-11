using ChessReviewApp.Server.Hubs;
using ChessReviewApp.Server.Services;
using Scalar.AspNetCore;

var builder = WebApplication.CreateBuilder(args);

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

builder.Services.AddControllers();
builder.Services.AddOpenApi();
builder.Services.AddSignalR(); // Rejestracja serwisów SignalR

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
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Threading.Tasks;
using ChessReviewApp.Server.Models;


namespace ChessReviewApp.Server.Services
{
    public class StockfishEngine : IDisposable
    {
        private readonly string _stockfishPath;
        private Process? _stockfishProcess;

        public StockfishEngine(string path)
        {
            _stockfishPath = path;
        }

        public void Start()
        {
            _stockfishProcess = new Process
            {
                StartInfo = new ProcessStartInfo
                {
                    FileName = _stockfishPath,
                    UseShellExecute = false,
                    CreateNoWindow = true,
                    RedirectStandardInput = true,
                    RedirectStandardOutput = true
                }
            };
            _stockfishProcess.Start();

            _stockfishProcess.StandardInput.WriteLine("uci");
            _stockfishProcess.StandardInput.WriteLine("isready");

            while (_stockfishProcess.StandardOutput.ReadLine() is string line)
            {
                if (line == "readyok") break;
            }
                    
        }
        public async Task<List<EngineMove>> FindBestMovesAsync_FEN(string fen, int depth, int multiPv = 1)
        {
            await ConfigureEngineAsync(multiPv);
            await WriteCommandAsync($"position fen {fen}");
            await WriteCommandAsync($"go depth {depth}");

            return await ParseEngineOutputAsync(multiPv);
        }
        public async Task<List<EngineMove>> FindBestMovesAsync_UCI(string[] uciMoves, int depth, int multiPv = 1)
        {
            await ConfigureEngineAsync(multiPv);
            await WriteCommandAsync("ucinewgame");

            string uciMoveString = string.Join(" ", uciMoves ?? Array.Empty<string>()).Trim();
            string positionCommand = string.IsNullOrEmpty(uciMoveString)
                ? "position startpos"
                : $"position startpos moves {uciMoveString}";

            await WriteCommandAsync(positionCommand);
            await WriteCommandAsync($"go depth {depth}");

            return await ParseEngineOutputAsync(multiPv);
        }

        // Helping methods
        private async Task ConfigureEngineAsync(int multiPv)
        {
            await WriteCommandAsync("setoption name Threads value 1");
            await WriteCommandAsync($"setoption name MultiPV value {multiPv}");
        }

        private async Task WriteCommandAsync(string command)
        {
            if (_stockfishProcess == null)
                throw new InvalidOperationException("Stockfish process is not running.");

            await _stockfishProcess.StandardInput.WriteLineAsync(command);
        }
        private async Task<List<EngineMove>> ParseEngineOutputAsync(int multiPv)
        {
            var bestMoves = new Dictionary<int, EngineMove>();
            while (await _stockfishProcess!.StandardOutput.ReadLineAsync() is { } line)
            {
                if (line.StartsWith("info") && line.Contains(" pv "))
                {
                    var parts = line.Split(' ', StringSplitOptions.RemoveEmptyEntries);
                    var move = new EngineMove();
                    int currentMultiPv = 1;

                    for (int i = 0; i < parts.Length; i++)
                    {
                        switch (parts[i])
                        {
                            case "multipv":
                                currentMultiPv = int.Parse(parts[++i]);
                                break;
                            case "score":
                                if (parts[i + 1] == "cp")
                                {
                                    move.Centipawns = int.Parse(parts[i + 2]);
                                    move.MateIn = 0;
                                }
                                else if (parts[i + 1] == "mate")
                                {
                                    move.MateIn = int.Parse(parts[i + 2]);
                                    move.Centipawns = move.MateIn > 0 ? 100000 - move.MateIn : -100000 - move.MateIn;
                                }
                                i += 2;
                                break;
                            case "pv":
                                move.BestMove = parts[++i];
                                i = parts.Length;
                                break;
                        }
                    }

                    if (!string.IsNullOrEmpty(move.BestMove))
                    {
                        bestMoves[currentMultiPv] = move;
                    }
                }
                else if (line.StartsWith("bestmove"))
                {
                    break;
                }
            }

            var finalMoves = new List<EngineMove>();
            for (int i = 1; i <= multiPv; i++)
            {
                if (bestMoves.TryGetValue(i, out var move))
                {
                    finalMoves.Add(move);
                }
            }

            return finalMoves;
        }

        public void Stop()
        {
            if (_stockfishProcess == null) return;

            try
            {
                if (!_stockfishProcess.HasExited)
                {
                    _stockfishProcess.StandardInput.WriteLine("quit");
                    if (!_stockfishProcess.WaitForExit(1000))
                    {
                        _stockfishProcess.Kill();
                    }
                }
            }
            catch (InvalidOperationException)
            {
            }
            catch (Exception ex)
            {
                Debug.WriteLine($"Error stopping Stockfish: {ex.Message}");
            }
        }
        public void Dispose()
        {
            Stop();
            _stockfishProcess?.Dispose();
        }
    }
}
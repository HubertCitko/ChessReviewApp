import { Chess } from 'chess.js';
export const parsePgnToRows = (pgnString) => {
    const game = new Chess();
    game.loadPgn(pgnString);

    const rawHistory = game.history({ verbose: true });
    const timesMatches = [...pgnString.matchAll(/\[%clk (.*?)\]/g)];
    const times = timesMatches.map(match => match[1]);

    const replayGame = new Chess()

    const allMoves = rawHistory.map((move, index) => {
        const isCapture = move.flags.includes('c') || move.flags.includes('e');
        const capturedPiece = move.captured ?? null;
        const legalMovesCount = replayGame.moves().length;
        replayGame.move(move);

        return {
            san: move.san,
            fen: replayGame.fen(),
            time: times[index] || "0:00:00",
            color: move.color,
            to: move.to,
            uci: move.from + move.to + (move.promotion || ''),
            isCapture,
            capturedPiece,
            isForced: legalMovesCount === 1
        };
    });
    const rows = [];
    for (let i = 0; i < allMoves.length; i += 2)
    {
        rows.push({
            moveNumber: Math.floor(i / 2) + 1,
            white: allMoves[i],
            black: allMoves[i + 1] || null
        })
    }
    return rows;
};
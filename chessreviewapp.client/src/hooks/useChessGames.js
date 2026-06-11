import { useState } from 'react';

const getMatchResult = (player, opponent) => {
    if (player.result === 'win') return 'Win';
    if (opponent.result === 'win') return 'Loss';
    return 'Draw';
};

export const useChessGames = () => {
    const [games, setGames] = useState([]);
    const [stats, setStats] = useState({ wins: 0, losses: 0, draws: 0 });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');

    const fetchGames = async (username) => {
        setLoading(true);
        setError('');
        setGames([]);
        setStats({ wins: 0, losses: 0, draws: 0 });

        try {
            const archivesRes = await fetch(`https://api.chess.com/pub/player/${username}/games/archives?nocache=${Date.now()}`);
            if (!archivesRes.ok) throw new Error('Could not fetch archives. Please check the username and try again.');

            const archivesData = await archivesRes.json();
            if (!archivesData.archives || archivesData.archives.length === 0) throw new Error('This player has no recorded games.');

            const last12MontsUrls = archivesData.archives.slice(-12);
            const gamesPromises = last12MontsUrls.map(url => fetch(url).then(res => res.json()));
            const monthsData = await Promise.all(gamesPromises);

            let allRecentGames = [];
            monthsData.forEach(month => {
                if (month.games) { allRecentGames = [...allRecentGames, ...month.games] }
            });

            const recentGames = allRecentGames.sort((a, b) => b.end_time - a.end_time).slice(0, 1000);

            let w = 0, l = 0, d = 0;
            recentGames.forEach(game => {
                const isWhite = game.white.username.toLowerCase() === username.toLowerCase();
                const player = isWhite ? game.white : game.black;
                const opponent = isWhite ? game.black : game.white;
                const result = getMatchResult(player, opponent);
                if (result === 'Win') w++;
                else if (result === 'Loss') l++;
                else d++;
            });
            setStats({ wins: w, losses: l, draws: d });
            setGames(recentGames);
        }
        catch (err) {
            setError(err.message);
        }
        finally {
            setLoading(false);
        }
    }
    return { games, stats, loading, error, fetchGames };
};
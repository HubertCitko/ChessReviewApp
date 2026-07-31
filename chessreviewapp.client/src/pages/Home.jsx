import { useState, useMemo, useEffect} from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useChessGames } from '../hooks/useChessGames';
import StatsPanel from '../components/Home/StatsPanel';
import GameRow from '../components/Home/GameRow';
import '../index.css';
import { useDatabaseAvailibility } from '../hooks/useDatabaseAvailability';

function Home() {
    const [searchParams, setSearchParams] = useSearchParams();
    const [username, setUsername] = useState(() => {
        const urlUser = searchParams.get('user');
        const localUser = localStorage.getItem('lastSearchedUser');
        return urlUser || localUser || '';
    });
    const navigate = useNavigate();

    const { games, stats, loading, error, fetchGames } = useChessGames();

    const gameUUIDs = useMemo(() => {
        return games.map(game => game.uuid);
    }, [games]);
    const availibleGamesInDb = useDatabaseAvailibility(gameUUIDs);

    useEffect(() => {
        if (username) {
            fetchGames(username);
            setSearchParams({ user: username });
        }
    }, []);
    const handleSearch = (e) => {
        e.preventDefault();
        if (username) {
            setSearchParams({ user: username })
            localStorage.setItem('lastSearchedUser', username);
            fetchGames(username);
        }
    };

    const handleGameClick = (gameObj, isWhite, openingName) => {
        navigate(`/match/${username}/${gameObj.uuid}`, {
            state: {
                selectedGame: gameObj,
                isWhite: isWhite,
                openingName: openingName
            }
        });
    };

    const handleDevClick = (gameObj, isWhite, openingName) => {
        navigate(`/DEV/MoveStatistics/${username}/${gameObj.uuid}`, {
            state: {
                selectedGame: gameObj,
                isWhite: isWhite,
                openingName: openingName
            }
        });
    };

    return (
        <div className="min-h-screen bg-[#191a24] pt-24 pb-24 font-sans text-gray-800 flex justify-center">
            <div className="w-11/12 max-w-6xl h-1/2 bg-[#2b2d42] p-8 rounded-lg shadow-lg border border-[#b429f9]">

                <h1 className="text-[#b429f9] text-2xl font-bold mb-4 mt-2 text-center bg-clip-text">
                    CHOOSE YOUR RECENT GAME
                </h1>

                <span className="text-center block mb-1 text-gray-400 sm:text-sm">
                    chess.com username:
                </span>

                <form onSubmit={handleSearch} className="flex flex-col gap-4 mb-10 justify-center items-center">
                    <input
                        type="text"
                        placeholder="Your nick (eg. MagnusCarlsen)"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="px-4 py-2 bg-[#454655] border border-[#9c43f8] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#b429f9] w-64 text-white"
                    />
                    <button
                        type="submit"
                        disabled={loading}
                        className="px-6 py-2 bg-[#b429f9] text-white font-semibold rounded-lg hover:bg-[#9c43f8] disabled:bg-[#9c43f8] transition-colors"
                    >
                        {loading ? 'Searching...' : 'Search'}
                    </button>
                </form>

                {error && (
                    <div className="p-4 mb-6 text-red-700 bg-red-100 rounded-lg text-center">
                        {error}
                    </div>
                )}

                {games.length > 0 && (
                    <>
                        <StatsPanel stats={stats} />
                        <h2 className="text-xl font-bold mb-6 text-[#b429f9] text-center">RECENT GAMES</h2>

                        <div className="flex flex-col gap-1">
                            <div className="grid grid-cols-[1.5fr_1fr_1fr_2.5fr_1fr_1fr_1fr_1fr] gap-4 px-4 text-gray-400 text-sm tracking-wide uppercase text-left font-medium">
                                <div>Date & Time</div>
                                <div>Checked</div>
                                <div>DevStats</div>
                                <div>Match Details</div>
                                <div className="text-center">Moves</div>
                                <div className="text-center">Time Control</div>
                                <div className="text-center">Type</div>
                                <div className="text-center">Result</div>
                            </div>

                            {games.map((game, index) => (
                                <GameRow
                                    key={game.uuid || index}
                                    game={game}
                                    username={username}
                                    onGameClick={handleGameClick}
                                    onDevClick={handleDevClick}
                                    isInDatabase={availibleGamesInDb[index] ?? false}
                                />
                            ))}
                        </div>
                    </>
                )}

            </div>
        </div>
    );
}

export default Home;
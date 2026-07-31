import { StopIcon, CheckCircleIcon, MinusCircleIcon, XCircleIcon } from "@heroicons/react/24/solid";
import { Clock, Wrench, SearchCheck } from 'lucide-react';
import {  } from 'lucide-react';
const getMatchResult = (player, opponent) => {
    if (player.result === 'win') return 'win';
    if (opponent.result === 'win') return 'loss';
    return 'draw';
};

const formatTimeControl = (tc) => {
    if (tc === '0+0') return 'Bullet';
    if (tc === '180+2') return 'Blitz';
    if (tc === '600+5') return 'Rapid';
    if (!tc || isNaN(tc.split('+')[0])) return '-';
    return `${Math.floor(parseInt(tc.split('+')[0], 10) / 60)} min`;
};

const MATCH_UI_CONFIG = {
    win: {
        label: 'Win',
        bgWrapper: 'bg-[#37583f]',
        textInner: 'text-[#22c459]',
        gradient: 'from-[#22c459]/20',
        Icon: CheckCircleIcon,
        iconColor: 'text-green-500'
    },
    loss: {
        label: 'Loss',
        bgWrapper: 'bg-[#4e2c2c]',
        textInner: 'text-[#e8413f]',
        gradient: 'from-[#e8413f]/20',
        Icon: XCircleIcon,
        iconColor: 'text-red-500'
    },
    draw: {
        label: 'Draw',
        bgWrapper: 'bg-[#5b4c20]',
        textInner: 'text-[#eab308]',
        gradient: 'from-[#eab308]/20',
        Icon: MinusCircleIcon,
        iconColor: 'text-[#eab308]'
    }
};

const GameRow = ({ game, username, onGameClick, onDevClick, isInDatabase}) => {
    const isWhite = game.white.username.toLowerCase() === username.toLowerCase();
    const player = isWhite ? game.white : game.black;
    const opponent = isWhite ? game.black : game.white;

    const matchResult = getMatchResult(player, opponent);
    const ui = MATCH_UI_CONFIG[matchResult];
    const gameRated = game.rated ? 'Rated' : 'Unrated';
    const date = new Date(game.end_time * 1000);
    const opening = game.eco ? decodeURIComponent(game.eco.split('/').pop().replaceAll('-', ' ')) : 'Unknown Opening';
    const timeControl = formatTimeControl(game.time_control);
    const numberOfMoves = game.fen.split(' ')[game.fen.split(' ').length - 1];

    return (
        <div
            onClick={() => onGameClick(game, isWhite, opening)}
            className={`
        relative group grid grid-cols-[1.5fr_0.5fr_1fr_2.5fr_1fr_1fr_1fr_1fr] items-center gap-4 p-4
        bg-[#454655] rounded shadow-sm cursor-pointer overflow-hidden
        border-y border-r border-t-transparent border-b-transparent border-r-transparent
        border-l-8 ${isWhite ? 'border-l-white' : 'border-l-gray-800'}
        hover:border-t-[#b429f9] hover:border-r-[#b429f9] hover:border-b-[#b429f9]
        transition-colors duration-500
      `}
        >
            <div className={`absolute inset-0 z-0 bg-gradient-to-l ${ui.gradient} to-transparent to-[35%] opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none`} />

            <div className="relative z-10 flex flex-col">
                <div className="text-xl text-gray-300 font-medium whitespace-nowrap">
                    {date.toLocaleDateString('en-EN', { day: 'numeric', month: 'long' })}
                </div>
                <div className="text-md text-gray-500 font-normal">
                    {date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </div>
            </div>
            <div className=" w-7 flex items-center gap-2">
                <SearchCheck className={`w-7 h-7 ${isInDatabase ? 'text-green-500 ' : 'text-black-500'}`} />
            </div>
            <button className="relative flex items-center justify-center z-10 text-center text-gray-400 w-[60px] h-[60px] border-3 rounded duration-700"
                onClick={(e) => {
                    e.stopPropagation();
                    onDevClick(game, isWhite, opening);
                }}
            >
                <Wrench className="w-10 h-10 text-gray-400 hover:text-[#b429f9] duration-700" />
            </button>
            <div className="relative z-10 flex flex-col items-start">
                <p className={`font-semibold lowercase text-lg flex items-center gap-1 ${isWhite ? 'text-[#b429f9]' : 'text-gray-300'}`}>
                    <StopIcon className="w-6 h-6 text-white" />
                    {isWhite ? player.username : opponent.username}
                    <span className="opacity-70">({isWhite ? player.rating : opponent.rating})</span>
                </p>
                <p className={`font-semibold lowercase text-lg flex items-center gap-1 ${!isWhite ? 'text-[#b429f9]' : 'text-gray-300'}`}>
                    <StopIcon className="w-6 h-6 text-gray-800 stroke-[3px]" />
                    {!isWhite ? player.username : opponent.username}
                    <span className="opacity-70">({!isWhite ? player.rating : opponent.rating})</span>
                </p>
                <p className="font-semibold text-xs text-gray-400 pt-2">{opening}</p>
            </div>

            <div className="relative z-10 text-center text-gray-400">
                number of moves: {numberOfMoves}
            </div>

            <div className="relative z-10 flex flex-col items-center gap-2">
                <Clock className="w-5 h-5 text-green-500" />
                <span className="text-sm text-gray-400 whitespace-nowrap">{timeControl}</span>
            </div>

            <div className="relative z-10 text-center text-gray-400">
                {gameRated}
            </div>

            <div className="relative z-10 flex justify-center">
                <div className={`rounded-md p-1 px-3 flex items-center justify-center ${ui.bgWrapper}`}>
                    <p className={`font-bold text-sm tracking-wider flex items-center gap-1 ${ui.textInner}`}>
                        <ui.Icon className={`w-5 h-5 mr-1 ${ui.iconColor}`} />
                        {ui.label}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default GameRow;
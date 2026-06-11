import { TrophyIcon, ArrowDownLeftIcon, MinusIcon } from "@heroicons/react/24/solid";

const StatsPanel = ({ stats }) => (
    <div className="flex w-80 justify-between mb-6 p-4 bg-[#2b2d42] rounded-s border border-[#b429f9] mx-auto">
        <div className="text-center w-1/3 border-r border-gray-300">
            <span className="block text-sm text-gray-500 uppercase tracking-wide">Wins</span>
            <div className="flex items-center justify-center mt-1">
                <TrophyIcon className="w-5 h-5 text-green-500 mr-1" />
                <span className="text-2xl font-bold text-green-600">{stats.wins}</span>
            </div>
        </div>
        <div className="text-center w-1/3 border-r border-gray-300">
            <span className="block text-sm text-gray-500 uppercase tracking-wide">Draws</span>
            <div className="flex items-center justify-center mt-1">
                <MinusIcon className="w-5 h-5 text-gray-500 mr-1" />
                <span className="text-2xl font-bold text-gray-600">{stats.draws}</span>
            </div>
        </div>
        <div className="text-center w-1/3">
            <span className="block text-sm text-gray-500 uppercase tracking-wide">Losses</span>
            <div className="flex items-center justify-center mt-1">
                <ArrowDownLeftIcon className="w-5 h-5 text-red-500 mr-1" />
                <span className="text-2xl font-bold text-red-600">{stats.losses}</span>
            </div>
        </div>
    </div>
);
export default StatsPanel;
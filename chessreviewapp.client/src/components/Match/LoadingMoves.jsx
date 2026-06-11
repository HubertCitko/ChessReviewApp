import {Loader2 } from 'lucide-react';

const LoadingMoves = ({ currentlyAnalyzedMove, analysisProgress }) => {
    return (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-[#2b2d42] px-6">
            <Loader2 className="w-12 h-12 text-[#b429f9] animate-spin mb-4" />
            <h2 className="text-xl font-bold mb-2">Analyzing Match...</h2>
            <p className="text-gray-400 mb-6 text-center text-sm">

                Engine is working on move: <span className="text-[#b429f9] font-mono">{currentlyAnalyzedMove || '...'}</span>

            </p>
            <div className="w-full bg-[#191a24] rounded-full h-4 mb-2 overflow-hidden border border-[#b429f9]/30">
                <div
                    className="bg-gradient-to-r from-[#b429f9] to-[#d685ff] h-4 rounded-full transition-all duration-300 ease-out"
                    style={{ width: `${analysisProgress}%` }}
                ></div>
            </div>
            <span className="text-sm text-gray-400 font-mono">{analysisProgress}%</span>
        </div>
    );
};

export default LoadingMoves;
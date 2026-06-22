const PlayerMetricCard = ({color, accuracy, estimatedElo}) => {
  return (
      <div className="grid grid-cols-1 gap-4">
          <div className="flex flex-col items-center gap-2 border border-[#b429f9] rounded-lg p-4 bg-[#191a24]">
              <span className="text-gray-300 text-sm">{color} Accuracy</span>
              <span className="text-[#b429f9] font-mono text-2xl font-bold">{accuracy}%</span>
              <div className="grid grid-cols-1 gap-4">
                  <div className="flex flex-col items-center gap-2 border border-[#b429f9]/50 rounded-lg p-4 bg-[#191a24]">
                      <span className="text-gray-300 text-sm">{color} estimated ELO</span>
                      <span className="text-[#b429f9] font-mono text-2xl font-bold">{estimatedElo}</span>
                  </div>
              </div>
          </div>
      </div>
  );
}

export default PlayerMetricCard;
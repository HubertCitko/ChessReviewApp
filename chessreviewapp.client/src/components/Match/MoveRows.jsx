import MoveIcon from './MoveIcon';


const MoveRows = ({ isWhite, moveIndex, rows, moveClassifications, onSelectMove}) => {
    return (

      <div className="h-full overflow-y-auto w-full pr-2 scrollbar-thin scrollbar-thumb-[#b429f9]/50 scrollbar-track-transparent">
          {rows.map((row, index) => {

              const whiteItem = moveClassifications[index * 2];
              const blackItem = moveClassifications[index * 2 + 1];

              const whiteClass = whiteItem?.classification || whiteItem?.Classification;
              const blackClass = blackItem?.classification || blackItem?.Classification;

              return (

                  <div key={index} className="grid grid-cols-[0.5fr_1fr_1fr] gap-2 px-2 py-3 cursor-pointer even:bg-[#252739] odd:bg-[#2b2d42] border-b border-[#191a24]">
                      <div className="text-gray-500 font-mono flex items-center justify-center">
                          {row.moveNumber}.
                      </div>
                      <div className={`flex flex-col hover:bg-[#3b3d52] p-1 rounded transition-colors ${moveIndex === (index * 2) + 1 ? 'bg-[#b429f9]/30 border border-[#b429f9]' : 'border border-transparent'}`}

                          onClick={() => {
                              onSelectMove(
                                  row.white.fen,
                                  { [isWhite ? 'mine' : 'oponent']: row.white.time },
                                  (index * 2) + 1
                              )

                          }}>

                          <div className="flex items-center">
                              <span className="font-bold text-white">{row.white.san}</span>
                              <MoveIcon classification={whiteClass} className="inline ml-1 w-4 h-4" />
                          </div>
                          <span className="text-xs text-gray-400 font-mono">{row.white.time}</span>
                      </div>

                      <div className={`flex flex-col hover:bg-[#3b3d52] p-1 rounded transition-colors ${moveIndex === (index * 2) + 2 ? 'bg-[#b429f9]/30 border border-[#b429f9]' : 'border border-transparent'}`}

                          onClick={() => {
                              if (row.black) {
                                  onSelectMove(
                                      row.black.fen,
                                      { [isWhite ? 'oponent' : 'mine']: row.black.time },
                                      (index * 2) + 2
                                  );
                              }
                          }}>

                          {row.black && (
                              <>
                                  <div className="flex items-center">
                                      <span className="font-bold text-gray-300">{row.black.san}</span>
                                      <MoveIcon classification={blackClass} className="inline ml-1 w-4 h-4" />
                                  </div>

                                  <span className="text-xs text-gray-500 font-mono">{row.black.time}</span>

                              </>
                          )}
                      </div>
                  </div>
              );
          })}
      </div>
  );
}

export default MoveRows;
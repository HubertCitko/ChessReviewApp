import { useState, useEffect } from 'react';

const DEFAULT_AVATAR = "https://www.chess.com/bundles/web/images/user-image.svg";
export const usePlayerProfiles = (selectedGame, isWhite) => {
    const [avatars, setAvatars] = useState({ mine: DEFAULT_AVATAR, oponent: DEFAULT_AVATAR });
    const [nicknames, setNicknames] = useState({ mine: "You", oponent: "Opponent" });
    const [elos, setElos] = useState({ mine: "?", oponent: "?" });
    const [nationalities, setNationalities] = useState({ mine: "?", oponent: "?" });

    useEffect(() => {
        if (!selectedGame) return;
        const fetchPofiles = async () => {
            try {
                const [whiteRes, blackRes] = await Promise.all([
                    fetch(`https://api.chess.com/pub/player/${selectedGame.white.username}`),
                    fetch(`https://api.chess.com/pub/player/${selectedGame.black.username}`)
                ]);
                const whiteData = await whiteRes.json();
                const blackData = await blackRes.json();

                const getCountry = (data) => data.country ? data.country.split('/').pop().toUpperCase() : "?";


                if (isWhite) {
                    setAvatars({ mine: whiteData.avatar || DEFAULT_AVATAR, oponent: blackData.avatar || DEFAULT_AVATAR });
                    setNicknames({ mine: whiteData.username || "You", oponent: blackData.username || "Opponent" });
                    setElos({ mine: selectedGame.white.rating || "?", oponent: selectedGame.black.rating || "?" });
                    setNationalities({ mine: getCountry(whiteData), oponent: getCountry(blackData) });
                } else {
                    setAvatars({ mine: blackData.avatar || DEFAULT_AVATAR, oponent: whiteData.avatar || DEFAULT_AVATAR });
                    setNicknames({ mine: blackData.username || "You", oponent: whiteData.username || "Opponent" });
                    setElos({ mine: selectedGame.black.rating || "?", oponent: selectedGame.white.rating || "?" });
                    setNationalities({ mine: getCountry(blackData), oponent: getCountry(whiteData) });
                }
            } catch (error) {
                console.error("Error fetching player profiles:", error);
            }
        };
        fetchPofiles();
    }, [selectedGame?.white?.username, selectedGame?.black?.username, isWhite]);

    return { avatars, nicknames, elos, nationalities };
};
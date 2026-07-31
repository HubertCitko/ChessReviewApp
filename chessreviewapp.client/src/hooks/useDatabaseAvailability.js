import { useState, useEffect } from 'react';
export const useDatabaseAvailibility = (gameUUIDs) => {
    const [gamesAvailibility, setGamesAvailibility] = useState([]);

    useEffect(() => {
        if (!gameUUIDs || gameUUIDs.length === 0) return;

        const fetchAvailibility = async () => {
            try {
                const response = await fetch('https://localhost:7058/api/AnalysisInDatabase/checkGamesInDatabase', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(gameUUIDs),
                });

                if (!response.ok) {
                    throw new Error(`Błąd HTTP: ${response.status}`);
                }

                const data = await response.json();
                setGamesAvailibility(data);
            } catch (error) {
                console.error("Error fetching games availibility:", error);
            }
        };

        fetchAvailibility();
    }, [gameUUIDs]);

    return gamesAvailibility;
};
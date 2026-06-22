require('dotenv').config({ path: __dirname + '/.env' });
const express = require('express');
const app = express();
const port = 3000;
app.use(express.json());
const { Client, GatewayIntentBits, Events } = require('discord.js');
let client = null; 

function StartBot() {
    if (client) {
        console.log("Bot already works");
        return false; 
    }
    client = new Client({
        intents: [GatewayIntentBits.Guilds]
    });

    client.once(Events.ClientReady, () => {
        console.log(`Bot loged in as ${client.user.tag}`);
    });

    client.login(process.env.DISCORD_TOKEN);
    return true;
} 

app.post('/send-dm', async (req, res) => {
    const { discordId, message, embeds } = req.body;

    if (!client || !client.isReady()) {
        return res.status(400).send({ error: "Bot not connected to discord!" });
    }

    if (!discordId) {
        return res.status(400).send({ error: "No discordId." });
    }

    try {
        const user = await client.users.fetch(discordId);

        const payload = {};

        if (message) payload.content = message;

        if (embeds && Array.isArray(embeds) && embeds.length > 0) {
            payload.embeds = embeds;
        }
        await user.send(payload);

        console.log(`DM sent to ${user.username}`);
        res.send({ status: "Message sent successfully!" });

    } catch (error) {
        console.error(`Error while sending message ${discordId}:`, error.message);
        res.status(500).send({ error: "Message not sent :C" });
    }
});

app.post('/start-bot', (req, res) => {
    const isStarting = StartBot();
    
    if (isStarting) {
        res.send({ status: "Bot Started" });
    } else {
        res.send({ status: "Bot Failed" });
    }
});

app.listen(port, () => {
    console.log(`Listening at:  http://localhost:${port}`);
});
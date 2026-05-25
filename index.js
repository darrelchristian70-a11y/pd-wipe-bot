const express = require("express");
const { Client, GatewayIntentBits } = require("discord.js");
require("dotenv").config();

const app = express();
app.use(express.json());

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMembers
  ]
});

client.once("ready", () => {
  console.log(`Logged in as ${client.user.tag}`);
});

app.post("/wipe", async (req, res) => {
  try {
    const { secret, discordId } = req.body;

    if (secret !== process.env.SECRET) {
      return res.status(403).send("bad secret");
    }

    const guild = await client.guilds.fetch(process.env.GUILD_ID);
    const member = await guild.members.fetch(discordId);

    await member.kick("Wiped in PD");

    return res.send("Player kicked");
  } catch (err) {
    console.error(err);
    return res.status(500).send("failed");
  }
});

client.login(process.env.BOT_TOKEN);

app.listen(3000, () => {
  console.log("Server running");
});

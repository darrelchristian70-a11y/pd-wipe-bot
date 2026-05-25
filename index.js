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

function getFactionConfig(team) {
  if (team === "TokyoJujutsuSorcerer") {
    return {
      guildId: process.env.TOKYO_GUILD_ID,
      bloxlinkKey: process.env.TOKYO_BLOXLINK_API_KEY,
      name: "Tokyo"
    };
  }

  if (team === "KyotoJujutsuSorcerer") {
    return {
      guildId: process.env.KYOTO_GUILD_ID,
      bloxlinkKey: process.env.KYOTO_BLOXLINK_API_KEY,
      name: "Kyoto"
    };
  }

  return null;
}

async function getDiscordIdsFromRoblox(guildId, bloxlinkKey, robloxUserId) {
  const url =
    `https://api.blox.link/v4/public/guilds/${guildId}/roblox-to-discord/${robloxUserId}`;

  const response = await fetch(url, {
    headers: {
      Authorization: bloxlinkKey
    }
  });

  const data = await response.json();

  if (!response.ok) {
    console.log("Bloxlink error:", data);
    return [];
  }

  if (Array.isArray(data.discordIDs)) return data.discordIDs;
  if (Array.isArray(data.discordIds)) return data.discordIds;
  if (data.discordID) return [data.discordID];
  if (data.discordId) return [data.discordId];

  return [];
}

client.once("ready", () => {
  console.log(`Bot online as ${client.user.tag}`);
});

app.get("/", (req, res) => {
  res.send("PD Wipe Bot is online.");
});

app.post("/wipe", async (req, res) => {
  try {
    const { secret, robloxUserId, team } = req.body;

    if (secret !== process.env.SECRET) {
      return res.status(403).send("bad secret");
    }

    if (!robloxUserId) {
      return res.status(400).send("missing robloxUserId");
    }

    if (!team) {
      return res.status(400).send("missing team");
    }

    const config = getFactionConfig(team);

    if (!config) {
      return res.status(400).send(`unknown team: ${team}`);
    }

    if (!config.guildId || !config.bloxlinkKey) {
      return res.status(500).send(`missing ${config.name} Railway variables`);
    }

    const discordIds = await getDiscordIdsFromRoblox(
      config.guildId,
      config.bloxlinkKey,
      robloxUserId
    );

    if (!discordIds.length) {
      return res.status(404).send("No linked Discord account found");
    }

    const guild = await client.guilds.fetch(config.guildId);

    let kicked = 0;

    for (const discordId of discordIds) {
      const member = await guild.members.fetch(String(discordId)).catch(() => null);

      if (member) {
        await member.kick(`Wiped in PD. Roblox UserId: ${robloxUserId}`);
        kicked++;
      }
    }

    return res.send(`done; kicked ${kicked} member(s)`);
  } catch (err) {
    console.error(err);
    return res.status(500).send("failed");
  }
});

client.login(process.env.BOT_TOKEN);

app.listen(process.env.PORT || 3000, () => {
  console.log("Server running");
});

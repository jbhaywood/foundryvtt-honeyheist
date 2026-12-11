import { HoneyHeistActor } from "./actor.js";
import { CharacterData, ItemData } from "./data-models.js";
import { HONEYHEIST } from "./config.js";
import { HoneyHeistActorSheet } from "./actor-sheet.js";
import { HoneyHeistItemSheet } from "./item-sheet.js";

Hooks.once("init", async function () {
	console.log(`HoneyHeist: Initializing`);

	CONFIG.HONEYHEIST = HONEYHEIST;

	// Define custom Document classes and the data models for each type
	CONFIG.Actor.documentClass = HoneyHeistActor;
	CONFIG.Actor.dataModels.character = CharacterData;
	CONFIG.Item.dataModels.item = ItemData;

	// Register sheet application classes
	const { DocumentSheetConfig } = foundry.applications.apps;
	DocumentSheetConfig.registerSheet(Actor, "honeyheist", HoneyHeistActorSheet, { label: "Honey Heist Character Sheet (Default)", makeDefault: true });
	DocumentSheetConfig.registerSheet(Item, "honeyheist", HoneyHeistItemSheet, { label: "Honey Heist Item Sheet (Default)", makeDefault: true });

	// Optional, fan-made disguise rules (upstream issue #9). Off by default.
	game.settings.register("honey-heist", "disguises", {
		name: "HH.SettingDisguisesName",
		hint: "HH.SettingDisguisesHint",
		scope: "world",
		config: true,
		type: Boolean,
		default: false,
		onChange: () => {
			for (const app of foundry.applications.instances.values()) {
				if (app instanceof HoneyHeistActorSheet) app.render({ position: { height: HoneyHeistActorSheet.sheetHeight } });
			}
		}
	});

	// Load the sheet templates up front so the first sheet opens without a fetch.
	foundry.applications.handlebars.loadTemplates([
		"systems/honey-heist/templates/actor-sheet.html",
		"systems/honey-heist/templates/item-sheet.html"
	]);

	// CONFIG.debug.hooks = true;
});

Hooks.once("ready", async function () {
	// Make sure all roll tables are always present.
	const existingRollTables = [];
	const rollTablesToAdd = [];
	const rollTables = {
		Organizer: "/systems/honey-heist/resources/roll-tables/fvtt-RollTable-Organizer.json",
		Setting: "/systems/honey-heist/resources/roll-tables/fvtt-RollTable-Setting.json",
		Location: "/systems/honey-heist/resources/roll-tables/fvtt-RollTable-Location.json",
		Prize: "/systems/honey-heist/resources/roll-tables/fvtt-RollTable-Prize.json",
		Security: "/systems/honey-heist/resources/roll-tables/fvtt-RollTable-Security.json",
		Twist: "/systems/honey-heist/resources/roll-tables/fvtt-RollTable-Twist.json"
	};

	for (const document of game.tables.contents) {
		existingRollTables.push(document.name);
	}

	for (let [key, value] of Object.entries(rollTables)) {
		if (existingRollTables.indexOf(key) === -1) {
			const response = await fetch(value);
			rollTablesToAdd.push(await response.json());
		}
	}

	RollTable.create(rollTablesToAdd);
});

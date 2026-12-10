/**
 * The choice lists for a Honey Heist character. Each list starts with the
 * "Roll" placeholder at index 0; the attribute dice add +1 to skip it.
 * The keys are what's saved on the actor, so they must not change.
 */
export const HONEYHEIST = {
	descriptors: {
		none: "Roll",
		rookie: "Rookie",
		"washed-up": "Washed-up",
		retired: "Retired",
		unhinged: "Unhinged",
		slick: "Slick",
		incompetent: "Incompetent"
	},
	bearTypes: {
		none: "Roll",
		grizzly: "Grizzly (Terrify)",
		polar: "Polar (Swim)",
		panda: "Panda (Eat anything that looks like bamboo)",
		black: "Black (Climb)",
		sun: "Sun (Sense honey)",
		"honey-badger": "Honey Badger (Carnage)"
	},
	roles: {
		none: "Roll",
		muscle: "Muscle",
		brains: "Brains",
		driver: "Driver",
		hacker: "Hacker",
		thief: "Thief",
		face: "Face"
	},
	hats: {
		none: "Roll",
		tribly: "Tribly",
		top: "Top",
		bowler: "Bowler",
		"flat-cap": "Flat Cap",
		cowboy: "Cowboy",
		fez: "Fez",
		crown: "Crown",
		"roll-twice": "Roll Twice!"
	}
};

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
		tribly: "Trilby",
		top: "Top",
		bowler: "Bowler",
		"flat-cap": "Flat Cap",
		cowboy: "Cowboy",
		fez: "Fez",
		crown: "Crown",
		"roll-twice": "Roll Twice!"
	},

	/**
	 * The optional, fan-made disguise rules: "Disguise table: fan-made, included
	 * with Honey Heist on itch.io; author uncredited." Each list is indexed by the
	 * d6 result, with index 0 meaning "not rolled yet". Within each table, a higher
	 * result is more believable, so the four results add up to the Human
	 * Believability Score (HBS).
	 */
	disguise: {
		colour: ["Roll", "Fluorescent Yellow", "Very 90s Tie Dyed", "Powder Blue + Frilly", "Black + White Striped", "Beige", "Black"],
		top: ["Roll", "Mittens", "Crop Top", "Tuxedo Jacket/Shirt + bow tie", "T-Shirt", "Jumper", "Trench Coat"],
		pattern: ["Roll", "Peach Velour", "Leopard Print", "Tartan", "Black Leather", "Blue Denim", "Grey"],
		bottom: ["Roll", "Y Fronts", "Knee Length Skirt", "Knickerbockers", "Bell Bottomed Flares", "Cargo Pants", "Smart Trousers"],
		accessory: ["None", "Pink Cowboy Hat", "Bejewelled Crown", "Badge that says BEAR 'N PROUD", "Tophat + Monocle", "Beautiful Blonde Wig", "Cool Shades"],
		/** The HBS modifier for each accessory, by the same index. */
		accessoryModifier: [0, -1, -2, -3, 1, 2, 3]
	}
};

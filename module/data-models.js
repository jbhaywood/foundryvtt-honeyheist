const { HTMLField, NumberField, ObjectField, SchemaField, StringField } = foundry.data.fields;

const BIOGRAPHY = "<p>It’s Honeycon. You are going to undertake the greatest heist the world has ever seen. Two Things – </p><p>One: You have a complex plan that requires precise timing.</p><p>Two: You are a GODDAMN BEAR.</p><p>You're not a talking bear, per se, but you can sort of mangle human speech through your bear mouth, maybe?</p>";

/** A stat runs from 0 to 6; reaching 6 in either one ends the game for that bear. */
const stat = () => new NumberField({ required: true, nullable: false, integer: true, min: 0, max: 6, initial: 3 });

/** A disguise slot holds its d6 result, or 0 before it's rolled (or, for the accessory, when there isn't one). */
const disguiseRoll = () => new NumberField({ required: true, nullable: false, integer: true, min: 0, max: 6, initial: 0 });

/** An attribute holds a key from one of the HONEYHEIST choice lists, or "" before it's chosen. */
const choice = () => new StringField({ required: true, blank: true, initial: "" });

/**
 * Data for the "character" Actor type. Field names match the old template.json,
 * so actors created before this model load unchanged.
 */
export class CharacterData extends foundry.abstract.TypeDataModel {
	static defineSchema() {
		return {
			biography: new HTMLField({ initial: BIOGRAPHY }),
			stats: new SchemaField({
				bear: stat(),
				criminal: stat()
			}),
			descriptor: choice(),
			"bear-type": choice(),
			role: choice(),
			hat: choice(),
			hat2a: choice(),
			hat2b: choice(),
			// Optional fan-made disguise rules (see HONEYHEIST.disguise).
			disguise: new SchemaField({
				colour: disguiseRoll(),
				top: disguiseRoll(),
				pattern: disguiseRoll(),
				bottom: disguiseRoll(),
				accessory: disguiseRoll()
			})
		};
	}

	/** @override */
	prepareDerivedData() {
		// The Human Believability Score is the total of the four outfit rolls, plus
		// the accessory's modifier. It's null until all four have been rolled.
		const d = this.disguise;
		const outfit = [d.colour, d.top, d.pattern, d.bottom];
		const modifier = CONFIG.HONEYHEIST.disguise.accessoryModifier[d.accessory] ?? 0;
		d.hbs = outfit.every((v) => v > 0) ? outfit.reduce((a, b) => a + b, 0) + modifier : null;
	}
}

/** Data for the "item" Item type. */
export class ItemData extends foundry.abstract.TypeDataModel {
	static defineSchema() {
		return {
			description: new HTMLField(),
			quantity: new NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 1 }),
			weight: new NumberField({ required: true, nullable: false, min: 0, initial: 0 }),
			attributes: new ObjectField()
		};
	}
}

//! The site's session run natively: seated bots play the cards of the same bots in `core`, and the searches report
//! what they tried as the JSON the site reads. No test here expects an error, because a `JsError` can be built only
//! in WebAssembly.

use briscolab_core::{Bot, Game, IsmctsBot, PimcBot};
use briscolab_wasm::Session;
use serde_json::{json, Value};

/// Plays the deal of `seed` in a session with `names` seated, checking every card against `bots`, the same bots
/// built in `core` from the same seeds.
fn assert_plays_as_core(seed: u32, names: [&str; 2], mut bots: [Box<dyn Bot>; 2], traced: bool) {
    let mut session = Session::new(seed);
    session.seat_bot(0, names[0], seed).unwrap();
    session.seat_bot(1, names[1], !seed).unwrap();
    let mut game = Game::new(u64::from(seed));
    while let Some(player) = game.to_play() {
        let card = bots[player.index()].act(&game.observation(player));
        if traced {
            session.think_traced().unwrap();
        } else {
            session.think().unwrap();
        }
        while !session.step(7) {}
        assert_eq!(session.play_thought().unwrap(), card.index(), "seed {seed}");
        game.play(card).unwrap();
    }
}

fn parse(text: String) -> Value {
    serde_json::from_str(&text).unwrap()
}

fn array(value: &Value) -> &[Value] {
    value.as_array().unwrap()
}

fn index(value: &Value) -> usize {
    value.as_u64().unwrap() as usize
}

#[test]
fn seated_pimc_plays_the_cards_of_pimc_in_core() {
    for seed in 0..10 {
        let bots: [Box<dyn Bot>; 2] = [
            Box::new(PimcBot::new(20, u64::from(seed))),
            Box::new(PimcBot::new(20, u64::from(!seed))),
        ];
        assert_plays_as_core(seed, ["pimc:20", "pimc:20"], bots, false);
    }
}

#[test]
fn thinking_with_a_trace_plays_the_cards_of_the_bots_in_core() {
    for seed in 0..5 {
        let bots: [Box<dyn Bot>; 2] = [
            Box::new(IsmctsBot::new(60, u64::from(seed))),
            Box::new(PimcBot::new(10, u64::from(!seed))),
        ];
        assert_plays_as_core(seed, ["ismcts:60", "pimc:10"], bots, true);
    }
}

#[test]
fn pimc_reports_its_deals_in_its_reasoning_and_in_its_trace() {
    let mut session = Session::new(5);
    session.seat_bot(0, "pimc:12", 9).unwrap();
    session.think().unwrap();
    assert!(!session.step(5));
    let reasoning = parse(session.reasoning().unwrap());
    assert_eq!(reasoning["kind"], "sampling");
    assert_eq!(reasoning["deals"], 5);
    assert_eq!(reasoning["budget"], 12);
    assert_eq!(array(&reasoning["samples"]).len(), 5);

    assert!(session.step(100));
    let reasoning = parse(session.reasoning().unwrap());
    assert_eq!(reasoning["deals"], 12);
    let cards = array(&reasoning["cards"]);
    let samples = array(&reasoning["samples"]);
    let numbers: Vec<usize> = samples.iter().map(|s| index(&s["deal"])).collect();
    assert_eq!(numbers, [12, 11, 10, 9, 8, 7, 6, 5]);

    let trace = parse(session.trace().unwrap());
    assert_eq!(trace["kind"], "sampling");
    let deck = array(&trace["deck"]);
    assert_eq!(deck.len(), 40);
    assert!(deck.iter().enumerate().all(|(i, card)| card["index"] == i));
    let hand: Vec<&Value> = cards.iter().map(|c| &c["card"]["index"]).collect();
    assert_eq!(array(&trace["cards"]).iter().collect::<Vec<_>>(), hand);
    let deals = array(&trace["deals"]);
    assert_eq!(deals.len(), 12);
    for sample in samples {
        let deal = &deals[index(&sample["deal"]) - 1];
        assert_eq!(sample["points"], deal["points"]);
        assert_eq!(array(&sample["points"]).len(), cards.len());
        let imagined: Vec<&Value> = array(&sample["hand"]).iter().map(|c| &c["index"]).collect();
        assert_eq!(array(&deal["hand"]).iter().collect::<Vec<_>>(), imagined);
        assert_eq!(imagined.len(), 3);
    }
    for (i, card) in cards.iter().enumerate() {
        let total: f64 = deals.iter().map(|d| d["points"][i].as_f64().unwrap()).sum();
        let expected = card["expectedPoints"].as_f64().unwrap();
        assert!((expected - total / 12.0).abs() < 1e-9);
    }
}

#[test]
fn a_traced_ismcts_search_reports_its_tree_and_every_iteration() {
    let mut session = Session::new(5);
    session.seat_bot(0, "ismcts:40", 9).unwrap();
    session.think_traced().unwrap();
    session.step(15);
    let trace = parse(session.trace().unwrap());
    assert_eq!(trace["kind"], "search");
    assert_eq!(array(&trace["deck"]).len(), 40);
    let nodes = array(&trace["nodes"]);
    assert_eq!(
        nodes[0],
        json!({ "card": null, "mover": null, "parent": null })
    );
    for (i, node) in nodes.iter().enumerate().skip(1) {
        assert!(index(&node["card"]) < 40);
        assert!(index(&node["mover"]) < 2);
        assert!(index(&node["parent"]) < i);
    }
    let iterations = array(&trace["iterations"]);
    assert_eq!(iterations.len(), 15);
    for iteration in iterations {
        assert_eq!(array(&iteration["hand"]).len(), 3);
        let path = array(&iteration["path"]);
        assert!(!path.is_empty());
        assert!(path.iter().all(|node| index(node) < nodes.len()));
        assert!(index(&iteration["points"]) <= 120);
    }

    // A card's visits in the reasoning are the iterations whose path starts at that card.
    let reasoning = parse(session.reasoning().unwrap());
    for card in array(&reasoning["cards"]) {
        let starts = iterations
            .iter()
            .filter(|i| nodes[index(&i["path"][0])]["card"] == card["card"]["index"])
            .count();
        assert_eq!(card["visits"], starts);
    }
}

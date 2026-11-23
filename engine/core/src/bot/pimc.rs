use crate::bot::{playout, Bot, EndgameBot};
use crate::card::Card;
use crate::card_set::CardSet;
use crate::game::{Game, HAND_SIZE};
use crate::observation::Observation;
use crate::rng::Rng;

/// Perfect-information Monte Carlo: tries each card on many deals consistent with what the bot knows and keeps the
/// one that ends with the most points in total.
///
/// Every card is tried on the same `determinisations` deals. Each deal is played out by Hard for both sides while
/// the deck lasts, then exactly. With the deck empty it plays exactly, like [`EndgameBot`]. Reproducible from its
/// seed.
#[derive(Clone, Debug)]
pub struct PimcBot {
    determinisations: usize,
    rng: Rng,
}

impl PimcBot {
    /// Panics if `determinisations` is 0.
    pub fn new(determinisations: usize, seed: u64) -> PimcBot {
        assert!(
            determinisations > 0,
            "PIMC needs at least one determinisation"
        );
        PimcBot {
            determinisations,
            rng: Rng::new(seed),
        }
    }
}

impl Bot for PimcBot {
    fn act(&mut self, obs: &Observation) -> Card {
        if obs.deck_len == 0 {
            return EndgameBot.act(obs);
        }
        let mut search = PimcSearch::new(obs.clone(), self.determinisations, &mut self.rng);
        search.run(self.determinisations);
        search.best()
    }
}

/// What PIMC has found for one of the bot's cards.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct PimcCardStats {
    pub card: Card,
    /// The points the bot ended with after playing it, summed over the deals tried so far.
    pub total: u32,
    /// `total` over the number of deals tried, so points out of 120; 0 before the first deal.
    pub expected_points: f64,
}

/// One deal PIMC imagined: the opponent's hand in it and the points the bot ended with after each of its cards, in
/// the order of [`PimcSearch::stats`].
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct PimcDeal {
    pub opponent_hand: CardSet,
    /// A hand of fewer than [`HAND_SIZE`] cards leaves the last slots at 0.
    pub points: [u8; HAND_SIZE],
}

/// The search of [`PimcBot`] run in steps, so a caller can stop it on a clock of its own and read what it has found
/// so far. [`PimcBot::act`] runs the same search, so a step-by-step run plays the same card.
#[derive(Clone, Debug)]
pub struct PimcSearch {
    obs: Observation,
    /// Every determinisation, in the order `run` tries them.
    games: Vec<Game>,
    totals: [u32; HAND_SIZE],
    deals: Vec<PimcDeal>,
}

impl PimcSearch {
    /// Deals every determinisation from `rng` at once, which leaves `rng` where [`PimcBot`] leaves its generator
    /// after a card. Panics if the deck is empty, where [`EndgameBot`] plays exactly, or if `determinisations` is 0.
    pub fn new(obs: Observation, determinisations: usize, rng: &mut Rng) -> PimcSearch {
        assert!(obs.deck_len > 0, "PIMC samples only while the deck lasts");
        assert!(
            determinisations > 0,
            "PIMC needs at least one determinisation"
        );
        let games = (0..determinisations)
            .map(|_| Game::determinise(&obs, rng))
            .collect();
        PimcSearch {
            obs,
            games,
            totals: [0; HAND_SIZE],
            deals: Vec::with_capacity(determinisations),
        }
    }

    /// Tries every card on `deals` more deals, never past the determinisations.
    pub fn run(&mut self, deals: usize) {
        let me = self.obs.player;
        let cards = self.obs.legal_moves();
        let done = self.deals.len();
        let end = done + deals.min(self.games.len() - done);
        for deal in &self.games[done..end] {
            let mut points = [0; HAND_SIZE];
            for (i, card) in cards.iter().enumerate() {
                let mut game = deal.clone();
                game.play(card).expect("a legal move");
                points[i] = playout(game, me);
                self.totals[i] += u32::from(points[i]);
            }
            self.deals.push(PimcDeal {
                opponent_hand: deal.hand(me.next()),
                points,
            });
        }
    }

    pub fn deals_done(&self) -> usize {
        self.deals.len()
    }

    pub fn determinisations(&self) -> usize {
        self.games.len()
    }

    /// Each of the bot's cards, in index order.
    pub fn stats(&self) -> Vec<PimcCardStats> {
        // Before the first deal every total is 0, and so is 0 over 1.
        let deals = self.deals.len().max(1) as f64;
        self.obs
            .legal_moves()
            .iter()
            .zip(self.totals)
            .map(|(card, total)| PimcCardStats {
                card,
                total,
                expected_points: f64::from(total) / deals,
            })
            .collect()
    }

    /// The card with the most points in total; ties go to the lowest index. Panics before the first deal.
    pub fn best(&self) -> Card {
        assert!(
            !self.deals.is_empty(),
            "PIMC has a best card only after a deal"
        );
        let mut best: Option<(Card, u32)> = None;
        for (card, total) in self.obs.legal_moves().iter().zip(self.totals) {
            if best.is_none_or(|(_, b)| total > b) {
                best = Some((card, total));
            }
        }
        best.expect("a legal move").0
    }

    /// The deals tried so far, in order.
    pub fn deals(&self) -> &[PimcDeal] {
        &self.deals
    }
}

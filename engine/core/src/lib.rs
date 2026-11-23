//! The rules engine for two-player Briscola, as written in `docs/rules.md`.
//!
//! A [`Game`] holds the full state; bots see only an [`Observation`]. A game is reproducible from its seed, and
//! the crate uses no threads, clock or OS randomness, so it builds for WebAssembly and Python unchanged.

pub mod bot;
pub mod card;
pub mod card_set;
pub mod duplicate;
pub mod game;
pub mod network;
pub mod observation;
pub mod player;
pub mod rng;
pub mod solver;
pub mod training;
pub mod trick;

pub use bot::{
    play_out, Bot, CardStats, EndgameBot, EndgameReason, GreedyBot, GreedyRule, HardBot, HardRule,
    Hypothesis, IsmctsBot, IsmctsSearch, Iteration, PimcBot, PimcCardStats, PimcDeal, PimcSearch,
    PpoBot, RandomBot, ShapeError, TreeNode,
};
pub use card::{Card, Rank, Suit, DECK_SIZE, TOTAL_POINTS};
pub use card_set::CardSet;
pub use duplicate::play_duplicate;
pub use game::{DeckError, Game, Outcome, PlayError, HAND_SIZE, HIDDEN_LEN, STOCK_SIZE, TRICKS};
pub use network::{Network, WeightsError};
pub use observation::{Encoding, Observation, MAX_ENCODING_LEN};
pub use player::{Player, PLAYERS};
pub use rng::Rng;
pub use solver::{solve, solve_each};
pub use training::TrainingGame;
pub use trick::{trick_winner, Trick};

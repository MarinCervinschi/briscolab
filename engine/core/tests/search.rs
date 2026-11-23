//! Determinisation, the exact endgame solver, and the search bots built on them.

use briscolab_core::*;

fn c(s: &str) -> Card {
    s.parse().unwrap()
}

/// Plays a seeded random game, calling `check` before every card with the game and the player to move.
fn random_game(seed: u64, mut check: impl FnMut(&Game, Player)) -> Game {
    let mut game = Game::new(seed);
    let mut bots = [RandomBot::new(seed), RandomBot::new(!seed)];
    while let Some(player) = game.to_play() {
        check(&game, player);
        let card = bots[player.index()].act(&game.observation(player));
        game.play(card).unwrap();
    }
    game
}

#[test]
fn a_determinised_game_shows_the_player_exactly_what_they_know() {
    for seed in 0..300 {
        random_game(seed, |game, _| {
            for player in Player::ALL {
                let obs = game.observation(player);
                let det = Game::determinise(&obs, &mut Rng::new(seed));
                assert_eq!(det.observation(player), obs, "seed {seed}");
            }
        });
    }
}

#[test]
fn a_determinised_game_holds_every_card_once_and_plays_to_the_end() {
    for seed in 0..300 {
        random_game(seed, |game, player| {
            let mut det = Game::determinise(&game.observation(player), &mut Rng::new(!seed));
            let places = [
                det.hand(Player::P0),
                det.hand(Player::P1),
                det.taken(Player::P0),
                det.taken(Player::P1),
                det.table().iter().copied().collect(),
                det.stock().iter().copied().collect(),
            ];
            assert_eq!(places.iter().map(|s| s.len()).sum::<usize>(), DECK_SIZE);
            let all = places.iter().fold(CardSet::EMPTY, |acc, &s| acc.union(s));
            assert_eq!(all, CardSet::FULL);
            play_out(
                &mut det,
                &mut [&mut RandomBot::new(1), &mut RandomBot::new(2)],
            )
            .unwrap();
        });
    }
}

#[test]
fn different_seeds_deal_the_hidden_cards_differently() {
    let game = Game::new(5);
    let obs = game.observation(Player::P0);
    let a = Game::determinise(&obs, &mut Rng::new(1));
    let b = Game::determinise(&obs, &mut Rng::new(2));
    assert_ne!(a.hand(Player::P1), b.hand(Player::P1));
}

#[test]
fn with_the_deck_empty_the_determinisation_is_the_real_game() {
    for seed in 0..300 {
        random_game(seed, |game, player| {
            if game.deck_len() > 0 {
                return;
            }
            let det = Game::determinise(&game.observation(player), &mut Rng::new(seed));
            for p in Player::ALL {
                assert_eq!(det.hand(p), game.hand(p), "seed {seed}");
            }
        });
    }
}

/// Plays the lowest card in hand, in index order.
struct LowestBot;

impl Bot for LowestBot {
    fn act(&mut self, obs: &Observation) -> Card {
        obs.legal_moves().nth(0).unwrap()
    }
}

/// Traced by hand: the reference game of `tests/rules.rs` after trick 17.
#[test]
fn the_solver_finds_the_best_line_of_a_reference_endgame() {
    let mut game = Game::from_deck(Card::all(), Player::P1).unwrap();
    while game.tricks().len() < 17 {
        let player = game.to_play().unwrap();
        let card = LowestBot.act(&game.observation(player));
        game.play(card).unwrap();
    }
    // Briscola coppe. P0 holds 7s 9s 10s with 56 points and leads; P1 holds 6s 8s 7c with 55. 9 points are left,
    // and P1's 7c takes one trick whatever happens. Leading the 9s gives P0 3 more; the 7s or the 10s give 4.
    assert_eq!(game.points(), [56, 55]);
    assert_eq!(solve(&game), Some((c("7s"), 60)));
}

#[test]
fn the_solver_guarantees_its_value_against_any_opponent() {
    for seed in 0..200 {
        let mut endgames = Vec::new();
        random_game(seed, |game, _| {
            if game.deck_len() == 0 {
                endgames.push(game.clone());
            }
        });
        for endgame in endgames {
            let player = endgame.to_play().unwrap();
            let (_, value) = solve(&endgame).unwrap();
            // The solver against any bot ends with at least its value; any bot against the solver, at most.
            for other in [
                &mut HardBot as &mut dyn Bot,
                &mut GreedyBot,
                &mut RandomBot::new(seed),
            ] {
                let mut game = endgame.clone();
                while let Some(p) = game.to_play() {
                    let card = if p == player {
                        solve(&game).unwrap().0
                    } else {
                        other.act(&game.observation(p))
                    };
                    game.play(card).unwrap();
                }
                assert!(game.points()[player.index()] >= value, "seed {seed}");

                let mut game = endgame.clone();
                while let Some(p) = game.to_play() {
                    let card = if p == player {
                        other.act(&game.observation(p))
                    } else {
                        solve(&game).unwrap().0
                    };
                    game.play(card).unwrap();
                }
                assert!(game.points()[player.index()] <= value, "seed {seed}");
            }
        }
    }
}

#[test]
fn the_solver_has_nothing_to_say_once_the_game_is_over() {
    let game = random_game(3, |_, _| {});
    assert_eq!(solve(&game), None);
}

#[test]
fn pimc_plays_exactly_once_the_deck_is_empty() {
    for seed in 0..100 {
        random_game(seed, |game, player| {
            if game.deck_len() > 0 {
                return;
            }
            let obs = game.observation(player);
            assert_eq!(
                PimcBot::new(5, seed).act(&obs),
                EndgameBot.act(&obs),
                "seed {seed}"
            );
        });
    }
}

#[test]
fn pimc_is_reproducible_from_its_seed() {
    let obs = Game::new(11).observation(Player::P0);
    let picks = |seed| PimcBot::new(20, seed).act(&obs);
    assert_eq!(picks(7), picks(7));
}

#[test]
fn ismcts_plays_exactly_once_the_deck_is_empty() {
    for seed in 0..100 {
        random_game(seed, |game, player| {
            if game.deck_len() > 0 {
                return;
            }
            let obs = game.observation(player);
            assert_eq!(
                IsmctsBot::new(5, seed).act(&obs),
                EndgameBot.act(&obs),
                "seed {seed}"
            );
        });
    }
}

#[test]
fn ismcts_is_reproducible_from_its_seed() {
    let obs = Game::new(11).observation(Player::P0);
    let picks = |seed| IsmctsBot::new(200, seed).act(&obs);
    assert_eq!(picks(7), picks(7));
}

#[test]
fn the_solver_gives_every_card_its_exact_result() {
    for seed in 0..100 {
        random_game(seed, |game, _| {
            if game.deck_len() > 0 {
                return;
            }
            let each = solve_each(game);
            assert_eq!(each.len(), game.legal_moves().len());
            let best = each
                .iter()
                .max_by_key(|&&(c, p)| (p, std::cmp::Reverse(c.index())));
            assert_eq!(best.copied(), solve(game), "seed {seed}");
        });
    }
}

#[test]
fn ismcts_run_in_steps_plays_the_card_of_one_run() {
    for seed in 0..20 {
        let obs = Game::new(seed).observation(Player::P0);
        let mut search = IsmctsSearch::new(obs.clone(), Rng::new(seed));
        for _ in 0..7 {
            search.run(13);
        }
        search.run(9);
        assert_eq!(search.iterations(), 100);
        assert_eq!(
            search.best(),
            IsmctsBot::new(100, seed).act(&obs),
            "seed {seed}"
        );
    }
}

#[test]
fn ismcts_reports_its_visits_and_the_hands_it_imagined() {
    let game = Game::new(4);
    let obs = game.observation(Player::P0);
    let mut search = IsmctsSearch::new(obs.clone(), Rng::new(4));
    search.run(200);
    let stats = search.stats();
    assert_eq!(stats.iter().map(|s| s.visits).sum::<u32>(), 200);
    assert!(stats.iter().all(|s| obs.hand.contains(s.card)));
    assert!(stats
        .iter()
        .all(|s| (0.0..=120.0).contains(&s.expected_points)));
    let hypotheses: Vec<_> = search.hypotheses().collect();
    assert_eq!(hypotheses.len(), 8);
    assert_eq!(hypotheses[0].iteration, 200);
    for h in hypotheses {
        assert_eq!(h.opponent_hand.len(), obs.hand_lens[1]);
        assert!(h.opponent_hand.is_disjoint(obs.hand));
        assert!(h.points <= 120);
    }
}

#[test]
fn pimc_run_in_steps_plays_the_card_of_one_run_and_leaves_the_same_generator() {
    for seed in 0..10 {
        let mut bot = PimcBot::new(12, seed);
        // The generator goes from card to card, as the bot's own does. A search that left it elsewhere would try
        // the next card on other deals.
        let mut rng = Rng::new(seed);
        random_game(seed, |game, player| {
            if game.deck_len() == 0 {
                return;
            }
            let obs = game.observation(player);
            let mut search = PimcSearch::new(obs.clone(), 12, &mut rng);
            for deals in [1, 4, 2, 9] {
                search.run(deals);
            }
            assert_eq!(search.deals_done(), 12);
            assert_eq!(search.best(), bot.act(&obs), "seed {seed}");
        });
    }
}

#[test]
fn pimc_reports_its_deals_and_each_cards_points_on_them() {
    for seed in 0..5 {
        random_game(seed, |game, player| {
            if game.deck_len() == 0 {
                return;
            }
            let obs = game.observation(player);
            let mut search = PimcSearch::new(obs.clone(), 10, &mut Rng::new(seed));
            assert_eq!(search.determinisations(), 10);
            assert!(search
                .stats()
                .iter()
                .all(|s| s.total == 0 && s.expected_points == 0.0));
            search.run(6);
            let (stats, deals) = (search.stats(), search.deals());
            assert_eq!(search.deals_done(), 6);
            assert_eq!(deals.len(), 6);
            let cards: Vec<Card> = stats.iter().map(|s| s.card).collect();
            assert_eq!(cards, obs.hand.iter().collect::<Vec<_>>());
            for deal in deals {
                assert_eq!(
                    deal.opponent_hand.len(),
                    obs.hand_lens[player.next().index()]
                );
                assert!(deal.opponent_hand.is_disjoint(obs.hand.union(obs.seen())));
            }
            for (i, card) in stats.iter().enumerate() {
                let total: u32 = deals.iter().map(|d| u32::from(d.points[i])).sum();
                assert_eq!(card.total, total);
                assert_eq!(card.expected_points, f64::from(total) / 6.0);
            }
            let most = stats.iter().map(|s| s.total).max().unwrap();
            let first = stats.iter().find(|s| s.total == most).unwrap();
            assert_eq!(search.best(), first.card, "seed {seed}");
        });
    }
}

#[test]
fn tracing_an_ismcts_search_changes_neither_its_tree_nor_its_generator() {
    for seed in 0..3 {
        random_game(seed, |game, player| {
            if game.deck_len() == 0 {
                return;
            }
            let obs = game.observation(player);
            let mut plain = IsmctsSearch::new(obs.clone(), Rng::new(seed));
            let mut traced = IsmctsSearch::traced(obs, Rng::new(seed));
            plain.run(150);
            traced.run(150);
            assert_eq!(traced.best(), plain.best(), "seed {seed}");
            assert_eq!(traced.stats(), plain.stats(), "seed {seed}");
            assert_eq!(traced.nodes(), plain.nodes(), "seed {seed}");
            assert_eq!(traced.rng(), plain.rng(), "seed {seed}");
        });
    }
}

#[test]
fn an_ismcts_trace_holds_every_iteration_and_its_path_through_the_tree() {
    for seed in 0..3 {
        random_game(seed, |game, player| {
            if game.deck_len() == 0 {
                return;
            }
            let obs = game.observation(player);
            let mut search = IsmctsSearch::traced(obs.clone(), Rng::new(seed));
            search.run(150);
            let (trace, nodes) = (search.trace(), search.nodes());
            assert_eq!(trace.len(), search.iterations());

            let mut visits = vec![0; nodes.len()];
            for iteration in trace {
                let first = iteration.path[0];
                assert!(first > 0 && nodes[first].parent == 0, "seed {seed}");
                assert!(obs.hand.contains(nodes[first].card));
                for step in iteration.path.windows(2) {
                    assert_eq!(nodes[step[1]].parent, step[0], "seed {seed}");
                }
                for &node in &iteration.path {
                    visits[node] += 1;
                }
            }
            for (i, node) in nodes.iter().enumerate() {
                assert_eq!(node.visits, visits[i], "seed {seed}");
                assert!(i == 0 || node.parent < i);
            }

            for hypothesis in search.hypotheses() {
                let iteration = &trace[hypothesis.iteration - 1];
                assert_eq!(hypothesis.opponent_hand, iteration.opponent_hand);
                assert_eq!(hypothesis.points, iteration.points);
            }
        });
    }
}

#[test]
fn an_untraced_ismcts_search_keeps_no_trace() {
    let mut search = IsmctsSearch::new(Game::new(4).observation(Player::P0), Rng::new(4));
    search.run(50);
    assert!(search.trace().is_empty());
}

/// A recorded game: seed 11, ISMCTS with 200 iterations seeded 3 against Hard. The site's engine plays the same
/// cards (web/src/engine/engine.test.ts).
#[test]
fn recorded_ismcts_game_seed_11() {
    let mut game = Game::new(11);
    play_out(&mut game, &mut [&mut IsmctsBot::new(200, 3), &mut HardBot]).unwrap();
    let tricks: Vec<String> = game
        .tricks()
        .iter()
        .map(|t| format!("{} {} {}", t.cards[0], t.cards[1], t.winner))
        .collect();
    let expected = "3d 4s P0, 8b 2d P1, 7c 6b P1, 5d 10d P0, 10s 1s P1, 2b 3b P0, 7s 5s P0, 6s 5b P0, 6c 7b P0, \
                    5c 2s P0, 10b 6d P1, 4b 9b P0, 2c 3c P1, 8c 1c P0, 3s 9d P1, 9s 7d P0, 10c 4c P0, 9c 4d P1, \
                    1d 8s P1, 1b 8d P0";
    assert_eq!(tricks.join(", "), expected);
    assert_eq!(game.points(), [60, 60]);
}

/// A recorded game: seed 11, PIMC with 20 determinisations seeded 3 against Hard.
#[test]
fn recorded_pimc_game_seed_11() {
    let mut game = Game::new(11);
    play_out(&mut game, &mut [&mut PimcBot::new(20, 3), &mut HardBot]).unwrap();
    let tricks: Vec<String> = game
        .tricks()
        .iter()
        .map(|t| format!("{} {} {}", t.cards[0], t.cards[1], t.winner))
        .collect();
    let expected = "3d 4s P0, 6b 2d P1, 7c 8b P1, 5d 10s P1, 10b 3b P0, 2b 7s P0, 10d 5s P0, 6d 5b P0, 6s 1s P1, \
                    7b 2s P1, 9b 5c P1, 4b 6c P1, 2c 3c P0, 1b 9d P1, 8d 8s P1, 9s 1d P0, 8c 1c P1, 4c 10c P0, \
                    4d 9c P0, 7d 3s P0";
    assert_eq!(tricks.join(", "), expected);
    assert_eq!(game.points(), [69, 51]);
}

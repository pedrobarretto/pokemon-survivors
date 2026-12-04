import { brasiliaDay } from '../game/day'
import { secretDex } from '../game/eventLegends'
import { gameDex } from '../site/pokedex'
import { today } from './save'

/**
 * The game's Pokédex as today shows it (the missions' clock, so the dev
 * console's `ps.date` moves it too): `gameDex()` without the species still
 * secret (an event legend before its reveal, `secretDex`). The Pokédex screen,
 * the Caixa do PC, the Trainer Card and the profile read this one.
 */
export const todayDex = () => gameDex(secretDex(brasiliaDay(today())))

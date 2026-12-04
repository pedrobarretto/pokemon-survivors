import { brasiliaDay } from '../game/day'
import { secretFamilyDex } from '../game/eventFamilies'
import { gameDex } from '../site/pokedex'
import { today } from './save'

/**
 * The game's Pokédex as today shows it (the missions' clock, so the dev
 * console's `ps.date` and `ps.natal` move it too): `gameDex()` without the
 * species still secret (a secret event family before the day it comes out,
 * `secretFamilyDex`). The Pokédex screen, the Caixa do PC, the Trainer Card
 * and the profile read this one.
 */
export const todayDex = () => gameDex(secretFamilyDex(brasiliaDay(today())))

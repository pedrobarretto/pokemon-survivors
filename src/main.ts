import '@fontsource/press-start-2p'
import '@fontsource/vt323'
import '@fontsource/jersey-10'
import '@fontsource/jersey-15'
import './ui/style.css'
// First, so its error listeners catch what goes wrong while the rest loads.
import { bugReportsEnabled, describeWith, deviceMemory, launchStep, runMoment, syncRunWatch, takeCrash, type Away } from './bugReport'
import type { BugCrash } from './game/bugReport'

import { playCry, playSfx, unlockAudio, type Sfx } from './engine/audio'
import { castSound } from './ui/castSounds'
import { createInput, type Input } from './engine/input'
import type { Vec } from './engine/math'
import { currentTheme, duckMusic, playTheme, type ThemeId } from './engine/music'
import { devLobbyTheme, leaveLobby, lobbyTheme } from './lobbyMusic'
import { advancePacer, pacer, resetPacer } from './engine/pacing'
import { budgetStats, CANVAS_BUDGETS, canvasBudget, canvasLosses, canvasRestored, canvasRoom, checkCanvases, compactDevice, context2d, drawThrew, dropLobbyArt, heldCanvases, heldCanvasesBy, holdCanvasBudget, onCanvasReset, readPixels, resetCanvases, setCanvasBudget, sweepArt, tickArt, wipeCanvases } from './engine/pixelart'
import { isIos } from './ui/installOffer'
import { frameStats, recentFrameMs, recordFrame, resetRunFrames, runFrames } from './engine/frameStats'
import { fitView, pickViewport } from './engine/viewport'
import { syncLaunchGap } from './ui/uiScale'
import { createRng } from './engine/rng'
import { BIOMES, type BiomeId, type WeatherId } from './data/biomes'
import { bodyOf } from './data/bodies'
import { MEGA_LINES, MEGAS, megasOf, type MegaDef, type MegaId } from './data/megas'
import { isRiftLegend } from './data/rifts'
import { isUltraBeast } from './data/ultraBeasts'
import { domainTheme } from './game/domain'
import { partnerOf } from './data/domains'
import { captureOutcome, setCaptureOutcome } from './render/capture'
import { captureByGift, captureOutcome as savedCapture, isCaptured, legendWantIn } from './game/capture'
import { hideoutCleared, holdsPass, usePass } from './game/hideoutPass'
import { bankRoamer, bankShinyRoamer, wildOf } from './game/questSave'
import { createQuests } from './game/quests'
import { questNews } from './ui/quests'
import { rushEnd, rushRingLine } from './ui/rush'
import { rushLineup, startRush } from './game/rush'
import { recordRush } from './game/questSave'
import { domainLines } from './ui/riftTitle'
import { isWaveLegend, LEGEND_THEME } from './data/legendBosses'
import { maskOf, OGERPON_MASKS } from './data/mythicals'
import { phaseForm, phasesOf } from './game/bossFight'
import { playsOgerpon } from './game/ogerpon'
import { ENEMIES, type EnemyDef, type EnemyId } from './data/enemies'
import { ITEMS } from './data/items'
import type { AchievementId } from './data/achievements'
import type { TraitId } from './data/traits'
import { REGIONS, STARTER_IDS, STARTERS, type StarterId } from './data/starters'
import { nextIsOfficial, quitSpendsAttempt } from './game/attempt'
import { challengeStart, type Challenge } from './game/challenge'
import { HATCHLING_IDS, HATCHLINGS, PLAYABLE, PLAYABLE_IDS, type HatchlingId, type PlayableId } from './data/hatchlings'
import { BEAST_BOOST, isForceLegend, isLegend, isRoamer, LEGEND_IDS, LEGENDS, legendSignature, ROAMER_IDS, type LegendId } from './data/legends'
import { accountHandle, accountState, accountsEnabled, accountUserId, backFromSignIn, devEmailCodes, giftInbox, onAccountChange, signIn, stageGifts, stageSyncedSave, startAccount, syncSave } from './account'
import { devCandyGoal, startCandyGoal } from './candyGoal'
import { devFestival, festivalView, startFestival } from './festival'
import type { PlazaStage } from './data/festivals'
import { festivalAnnounced } from './game/festival'
import { openFestival } from './ui/festival'
import type { BoutiqueTab } from './ui/boutiqueSeen'
import { identify, lobbyPress, startAnalytics, takeOpened, track, type CoopQueueEnd, type ErrorContext, type QueueEnd, type RunPerf } from './analytics'
import { firstGate, firstRunClock, firstSheets, firstStep, holdRunSteps, startFirstSession } from './firstSession'
import { enrol, enrolDevice, firstTime, forgetFirstTime, nextFirst, signedInLeaves, tourDue, updateFirstTime, type Arm, type TutorialOutcome } from './firstTime'
import { welcomeScreen } from './ui/welcome'
import { firstPartnerScreen } from './ui/firstPartner'
import { deviceInfo, deviceNow, resetMemoryPeaks, sampleMemory } from './telemetry'
import type { Crumb, CrumbMoment } from './crumb'
import { BAG_ITEMS, useArmed, type BagItem } from './game/bag'
import { armedTms, tmLimit } from './game/tmShelf'
import { branchNeeds, capLevel } from './game/evoItems'
import { runEvoItems } from './game/evoGate'
import { EVO_ITEM_IDS, EVO_ITEMS, SHOP_LEVEL_IDS, SHOP_LEVELS, type EvoItemId } from './data/shop'
import { shopIcon, tmPicture } from './ui/shopIcons'
import { CONSUMABLES } from './game/consumables'
import { BUFFS } from './data/consumables'
import { depositEggs, EGG_TIERS, eggRoom, EGGS, freeSlots, grantEgg, hatchEgg, incubatorSlots, isReady, toSteps, type EggTier, type Hatch } from './game/eggs'
import { useQuick } from './game/incubator'
import { biomeDevTools } from './ui/biomeDev'
import { addCandies, HAUNT_DEX, recordHunt } from './game/halloween'
import { christmasDaysLeft, christmasPhase, christmasStanding, daysToChristmas } from './game/christmas'
import { HALLOWEEN, isNightBoss, NIGHT_BOSSES } from './data/halloween'
import { jackIcon, treatIcon } from './render/halloweenArt'
import { brasiliaDay, isDayKey, previousDay, type DayKey } from './game/day'
import { spawnEnemy } from './game/enemies'
import { pickAlpha, spawnAlpha } from './game/alphas'
import { EVENTS, stageIndexAt } from './data/waves'
import { makeShiny } from './game/shiny'
import { MAP_EVENT_KINDS, MAP_EVENTS, spawnMapEvent, type MapEventKind } from './game/mapEvents'
import { MEOWTH_DEX } from './game/mapEventRules'
import { CASTFORM_FIND } from './data/seasonOneUnlocks'
import { seasonFindDevTools, seasonFindFeedback } from './ui/seasonFinds'
import { travelDevTools } from './ui/travelDev'
import { bankNuts, DEV_SHINY_CORE, nutFeedback, pathFeedback } from './ui/pathRun'
import { pathDevTools } from './ui/pathDev'
import { masteryNewsScreen } from './ui/mastery'
import { joinNotes, masteryChips, masteryToastContent } from './ui/masteryNote'
import type { MasteryNote } from './game/mastery'
import { cosmogChip, cosmogRunNote, cosmogToastContent, pathSheet, type CosmogNote } from './ui/legendPaths'
import { trialHud } from './ui/towerTrial'
import { startTrial } from './game/towerTrial'
import { jumpTutorial, startTutorial as beginTutorial, TUTORIAL_DEXES, type TutorialStepId } from './game/tutorial'
import { tutorialCoach, type TutorialCoach } from './ui/tutorialCoach'
import { NO_RANKS } from './game/meta'
import { COSMOG_DEX, PATH_FORMS, PATH_IDS, TOWERS, TRIALS, type TrialId } from './data/legendPaths'
import { clearTrial, cosmogStage, giantAwake, kubfuJoined, openForms, retakeFloor, ruinsRun, runPieces, templeRun } from './game/legendPaths'
import { FIELD, FIELD_MISSION_KINDS, TOGEPI_DEX, type FieldMissionKind } from './game/fieldMissionRules'
import { advancePhase, banishOffer, chooseOffer, createGame, eraseMove, offerAbilities, pairDuo, playerDex, rerollOffers, skipLevelUp, step, takeBerryLevelUps } from './game/game'
import { applyBuild, setDummies, setLens, startTraining } from './game/training'
import { BUILDS, buildOf, deleteBuild, pickBuild, pickedBuild, renameBuild, saveBuild, withBuildSets, type BuildSets } from './game/builds'
import { TRAINING } from './data/training'
import { DOJO_DEX } from './render/dojo'
import { STADIUM_DEX } from './render/stadium'
import { LAB_DEX } from './render/lab'
import { WINTER_DEX } from './render/natalMeadow'
import { trainingPanel } from './ui/training'
import { formAt, playerForm } from './game/branch'
import { unlockedAt } from './game/learnsets'
import { ABILITIES, type AbilityEffect, type AbilityId } from './data/abilities'
import { BRANCHES, branchesAt, familyDex, MEGA_BRANCH, type BranchId } from './data/branches'
import { abilityStacks, grantAbility } from './game/abilities'
import { abilityIcon } from './render/abilityArt'
import { berryReason, maxedMight, nothingToChoose, recomputeStats, xpFor } from './game/leveling'
import { atMegaBase, dropMegaStones, grantStone, heldMega, megaBaseName } from './game/mega'
import { REAPER } from './game/endless'
import { continueEndless } from './game/endlessSystem'
import { levelUpDevTools } from './game/levelUpDev'
import { legendDevTools } from './game/legendDev'
import { bankCapture, captureDevTools, showCapture } from './ui/capture'
import { riftDevTools } from './game/riftDev'
import { ultraDevTools } from './ui/ultraDev'
import { natalRunDevTools } from './ui/natalRunDev'
import { natalBossDevTools } from './ui/natalBossDev'
import { openBlizzardHunt, winterBossArrives, winterBossEvent } from './ui/natalBosses'
import { questDevTools } from './game/questDev'
import { rushDevTools } from './game/rushDev'
import { placeDevTools } from './game/placeDev'
import { placeFeedback } from './ui/places'
import { landmarkFeedback } from './ui/landmarks'
import { afterMapSign, announceMap } from './ui/mapSign'
import { MAP_ARCHETYPE_IDS, type MapArchetypeId } from './data/mapArchetypes'
import { PLACES } from './data/places'
import { kitDevTools } from './game/kitDev'
import { gaKitADevTools } from './game/gaKitADev'
import { winterKitBDevTools } from './game/winterKitBDev'
import { winterKitADevTools } from './ui/winterKitADev'
import { winterKitCDevTools } from './ui/winterKitCDev'
import { winterKitDDevTools } from './ui/winterKitDDev'
import { gaHookDevTools } from './gaHookDev'
import { fighterNow } from './game/gaHookSystem'
import { devicePattern } from './vivillonRegion'
import { parsePattern, setSeatPatterns } from './render/gaHookLook'
import { eggMoveDevTools } from './game/eggMovesDev'
import { learnDevTools } from './game/learnDev'
import { itemDropDevTools } from './game/itemDropDev'
import { maxedBuildDevTools } from './game/maxedBuildDev'
import { itemKitDevTools } from './game/itemKitDev'
import { tmDevTools } from './game/tmDev'
import { evoGateDevTools } from './game/evoGateDev'
import { duoDevTools } from './game/duoDev'
import { tensionDevTools } from './game/tensionDev'
import { hazardDevTools } from './game/hazardDev'
import { spitterDevTools } from './game/spitterDev'
import { cursePick } from './ui/cursePick'
import { pokeballPick } from './ui/pokeballPick'
import { dropPickup } from './game/pickups'
import { CURSES } from './data/curses'
import { CAST_SFX } from './ui/castSfx'
import { clearSpot, featureAt, featuresNear, footOf, inSolid, runArchetype, setArchetype } from './game/terrain'
import { TERRAIN, type SolidKind } from './data/terrain'
import type { LandmarkId } from './data/landmarks'
import { dexCounts, dexNews, dexStatus, mergeDex, recordRun, type Pokedex } from './game/dex'
import { dexCatch, dexSee } from './ui/pokedexDev'
import { devMastery } from './ui/masteryDev'
import type { DexRegion } from './data/nationalDex'
import { runEarnings, wonRun, type ConvertedEggs, type Save } from './game/meta'
import { equipStyle } from './game/style'
import { missionStatus, type MissionStatus } from './game/missions'
import { summarizeRun, type RunSummary } from './game/tally'
import { isRunMode, parseHandle, rankable, runMode, runResult, type RunMode } from './game/ranking'
import { rosterSchedule, type Roster } from './game/roster'
import { parseReplay, recordEvent, recordStep, resimulate, RULES_VERSION, rulesStanding, runRoster, startGame, startRecording, TICK, type Recorder, type ReplayStart } from './game/replay'
import { gameSpecial } from './game/special'
import { unlockShinyStarter } from './game/shinyStarters'
import { playsShiny } from './game/shinyPicks'
import { grantShadow, pickShadow, purifySteps, runVariant, type ShadowSave } from './game/shadow'
import { canWalkWith, companionForm, companionSparkles, OG_GIFT, SUPPORTER_TIERS, TIER_GIFTS, type CompanionId, type SupporterTier } from './game/supporters'
import { createCompanion, stepCompanion, type CompanionView } from './render/companion'
import { devSnow } from './ui/natalSupport'
import { MOVES } from './game/moves'
import type { Game, GameEvent, Offer, Phase, Player } from './game/types'
import { setWeather } from './game/weather'
import { render, warmScenery } from './render/draw'
import { createGovernor, detail, observeFrame, type SafeLevel } from './render/quality'
import { loadSafeMode, noteCleanRun, noteCrash, safeModeLevel, safeModeOn, setSafeLevel, setSafeMode, takeSafeNotice, type SafeChoice } from './safeMode'
import { drawJoystick } from './render/joystick'
import { blankSheets, cryUrl, loadAll, loadSpecies, overlayStats, portraitUrl, preloadShinies, releaseSprites, spriteMemory, streamSprites, sweepSprites, type Dex, type Variant } from './render/sprites'
import { castNeeds, runSprites, type SpriteNeed } from './render/spriteNeeds'
import { setMarkerInsets } from './render/mapEvents'
import { frameRaid, setRaidRoom } from './render/teraFx'
import { frameRush, setRushRoom } from './render/rush'
import { consumableIcon } from './render/props'
import { berryIcon, curseIcon, eggIcon, itemIcon, moveIcon, ribbonIcon, warmIcon } from './render/art'
import { TYPE_COLORS } from './data/types'
import { megaHasSheets, megaStoneIcon } from './render/megaFx'
import { denToast, dressBanner, raidBanner, shardToast, teraStrip } from './ui/teraNews'
import { celebrateShop, createTitleScene, drawPartyEmotes, drawTitleScene, meetPartner, revealShopkeeper, sceneAt, stepTitleScene, visitPlaza } from './render/titleScene'
import { festivalSprites, KECLEON_DEX, type PlazaFestival, type ShopLevel } from './render/plaza'
import { weatherIcon } from './render/weather'
import { formatDay, formatPokeDollars, loadShownLocale, locale, LOCALES, t, type Messages } from './i18n'
import { BOOT_SLOW_MS, clearBootNotice, showBootNotice } from './ui/bootNotice'
import { h, later, rich } from './ui/dom'
import { setActivePad } from './ui/inputLabels'
import { watchCursorMode } from './ui/cursorMode'
import { detectKeyLayout } from './ui/keyLayout'
import { captureRef, coopBoardsFaked, fakeCoopBoards, fakeEra1Boards, fakeWinBoards, flushRuns, onRulesBehind, outcomeGems, prefetchRanked, PROFILE_PARAM, rankingEnabled, stageInvite, startRanked, type RankedRun, type RankOutcome } from './ranking'
import { applyGift, DISCORD_GIFT, parseGiftContent, type GiftKind, type GiftReason } from './game/gifts'
import { NEW_YEAR_GIFT } from './game/newYearGift'
import { ERA1_GIFTS, era1Gifts, type Era1Tier } from './game/era1'
import { giftScreen } from './ui/gifts'
import { arenaGate, askSignIn, coopGate, emailGate, installedGate, playGate, realmGate } from './ui/account'
import { takeSignInPlace, type SignInPlace } from './signInPlace'
import { LANDING, TOWN_ROOMS, isTownRoomId, type TownRoomId } from './data/realmMap'
import { chaletStep } from './chalet'
import { chaletWords } from './i18n/natal/chalet'
import { chaletDev } from './ui/chaletDev'
import { setChaletShell } from './ui/chaletWay'
import { openChaletWindow } from './ui/chaletWindow'
import { isLocalRealm, realmUrl } from './realmUrl'
import { realmGame, realmJukebox, realmTheme } from './realmMusic'
import { openTracks, radio, radioOver, radioSounding, unlockAllTracks } from './radio'
import { nowPlaying, type MusicPlace } from './radioRules'
import { openRadio } from './ui/radio'
import { realmFriendsCount, realmTrainersCount } from './realm/friendsCount'
import { forceHour, isHourKind } from './realm/hours'
import { realmErrandsCount } from './realm/errandsCount'
import { lazyScreen, lazyStep } from './ui/lazy'
import { isCityId, type CityId, type PartyMode } from './net/realm'
import { trainerCardScreen } from './ui/trainer'
import { creatorScreen } from './ui/creatorTag'
import { creatorFaked, devCreator, knownCreator } from './creator'
import { discordScreen } from './ui/discord'
import { createHud, type Hud } from './ui/hud'
import { openGameModes } from './ui/gameModes'
import { loadLobbyMode, saveLobbyMode } from './ui/lobbyMode'
import { bankEggs, challengeToday, christmasRunToday, depositPokeDollars, halloweenToday, loadAttempt, loadSave, outbreakToday, recordRunProgress, saveAttempt, saveHatch, setToday, today, ultraToday, updateSave, writeSave, type Settings } from './ui/save'
import { challengeScreen, challengeShiny, type ChallengeSide } from './ui/challenge'
import { manaphyEggScene } from './ui/manaphyEgg'
import { hatchScene, incubator } from './ui/incubator'
import { cosmogEvolveScene } from './ui/cosmogEvolve'
import { medalChips, missionReport, missionsScreen, progressToast, titleBadge } from './ui/missions'
import { martDevTools } from './ui/martDev'
import { CARAVAN, STALL_IDS, STALLS, TAILOR, type StallId } from './data/visitors'
import { nextMilestone } from './game/loyalty'
import { plazaVisitors, setDevCaravan, setDevStall, stallSelling } from './ui/visitors'
import { missionDevTools } from './ui/missionsDev'
import { pcBoxScreen } from './ui/pcBox'
import { newsScreen } from './ui/news'
import { designSurveyScreen, forgetDesignSurvey, forgetSurvey, stageDesignSurveyDue, surveyScreen } from './ui/survey'
import { halloweenScreen } from './ui/halloween'
import { arenaSnowDev, dressArena } from './ui/natalArena'
import { dressMeadow, natalDecorDev, openNatal } from './ui/natalLobby'
import { drawNewYear, newYearInRun, newYearParty, stepNewYear } from './ui/newYear'
import { newYearDev } from './ui/newYearDev'
import { realmLifeDev } from './ui/realmLife'
import { realmNatalDev } from './ui/realmNatal'
import { rinkDev } from './ui/realmNatalPier'
import { bankPresents, natalLandmark, natalMissionFeedback, natalRunEvent, natalRunExtras, natalRunStarted } from './ui/natalRun'
import { natalMissionChips, natalMissionToast, noteNatalMissions } from './ui/natalMissions'
import { natalEconomyScreen } from './ui/natalEconomy'
import { loanedLog, onLoan, testDriveInvite, type TestDriveDoors } from './ui/testDrive'
import { devPresentGoal, startPresentGoal } from './presentGoal'
import { natalScreen } from './ui/natal'
import { natalVideoPlaying } from './ui/natalVideo'
import { pokedexScreen } from './ui/pokedex'
import { comboAlbum } from './ui/comboAlbum'
import { stageCombos } from './ui/comboAlbumDev'
import { addCombo, comboCount, type ComboPair } from './game/combos'
import { profileEditor, profileScreen } from './ui/profile'
import { rankingScreen, rankPanel } from './ui/ranking'
import { ARMED_DRAW, improvCount, isImprovised } from './game/runChoices'
import { improvText } from './ui/improv'
import { confirmDialog, flashScreen, levelUp, onScreenFlash, pauseMenu, results, textBox, type Screen } from './ui/screens'
import { flashHint, HINT_FLASH, HINT_MS, hintDue, markHintShown, noteFlash, wantFlashRow } from './ui/flashHint'
import { manualTip, takeManualTip, TIP_MS } from './ui/manualTip'
import { itemSwap } from './ui/itemSwap'
import { duoPair } from './ui/duoPair'
import { duoPairs } from './game/duoRules'
import { dropItem, needsSwap } from './game/itemDrop'
import { abilityPick, branchPick } from './ui/abilityPick'
import { tmPick } from './ui/tmPick'
import { isSettingsOpen, openSettings, settings, toggleMute } from './ui/settings'
import { mapEventFeedback } from './ui/mapEvents'
import { runShare, sharePreview, trainerShare } from './ui/share'
import type { ShopPlaza, VisitorShelf } from './ui/shop'
import { starterSelect } from './ui/starterSelect'
import { firstRunDue, guestChosenAt, guestGateDue, hostApp, onboardingStep, onOnboarding, rememberGuest, savePromptDue } from './onboarding'
import { takeHandoff } from './handoff'
import { firstRunTip, hideInAppHint, hideSiteLink, saveCard, showInAppHint, showSiteLink } from './ui/onboarding'
import { startLobbyTour, type LobbyTourEnd } from './ui/lobbyTour'
import { invitesScreen, resultsInvite } from './ui/invites'
import { forgetInstallNudge, installNudgeScreen, runningInstalled } from './ui/install'
import { forgetSupportAsk, supportAskScreen, takeSupportAsk } from './ui/supportAsk'
import { campaignScreen, forgetCampaigns } from './ui/promoCampaign'
import { forgetPromo, promoVideoLoud, xmasPromoScreen } from './ui/xmasPromo'
import { SUPPORT_MILESTONES, type SupportMilestone } from './ui/supportAskRules'
import { titleScreen, type LobbyFocus, type Meadow, type ShopTrip } from './ui/title'
import { creditsLine, supportersScreen } from './ui/supporters'
import type { PollKind } from './data/supporters'
import { fakeWall, knownTier, linkedPoll, patreonReturn, stageSupporterStatus, watchSupporterStatus } from './supporters'
import { suggestionsScreen } from './ui/suggestions'
import { banner, clearToasts, focusToasts, readRunToasts, runToast, tickToasts, toast, type ToastTone } from './ui/toasts'
import { bugReportForm, crashPrompt } from './ui/bugReport'
import { localPlayer, phaseOf } from './game/players'
import { activeCoopClient, addBots, arenaClient, botsTalk, tabBotLook, arenaQueueDeps, bankCoopRun, botStates, buildRefusal, closeArenaClient, coopClient, coopEventFor, coopQueueDeps, openArenaClient, coopNetPayload, coopUrl, lastCoopNet, linkedRoom, linkRoom, markBuildReload, removeBots, reportCoopNet, reportHeal, setCoopUrl, setCoopVpsUrl, setBotRelays, surrenderBots, type CoopNetOutcome } from './coopShell'
import { isQuickChat } from './game/versusSocial'
import { noteDraw, type NetStats } from './coop/netStats'
import type { CloseWhy, CoopClient } from './coop/client'
import { arenaLoadout, arenaSeat, coopAccess, coopStarter, fitsRoom, freshInvites, roomLegend, seatLoadout } from './coop/lobby'
import { capturedLegends, loadCoopLegend, saveCoopLegend } from './ui/coopLegend'
import { FRIEND_MILESTONES, REF_PARAM, type FriendMilestone } from './game/referral'
import { PROTOCOL, VPS_HOMES, parseRoomCode, type RoomView } from './net/protocol'
import { isRecord } from './game/parse'
import type { CoopInvite } from './game/friends'
import { dismissInvite, onPresence, setActivity } from './net/friends'
import { coopHub, coopRoom } from './ui/coopRoom'
import { coopQueueScreen, type CoopQueueScreen, type MatchJoin } from './ui/coopQueue'
import { followQueueRoom, joinCoopQueue, loadSearch, saveSearch, type CoopSearch, type QueueRoom } from './coop/queue'
import { friendsScreen, inviteBanner } from './ui/friends'
import { coopDriver, type CoopDriver } from './coop/driver'
import { createDrawView, updateDrawView, type DrawView } from './coop/view'
import { createScreenShake, feelShake, settleShake, type ScreenShake, type ShakeEvent } from './coop/shake'
import { createPrediction, predict, type Prediction } from './coop/predict'
import type { Runner } from './coop/runner'
import { coopOver } from './game/coop'
import { createTeamLayer, type TeamLayer } from './ui/teamLayer'
import { teamFeedback, teamMoment } from './ui/teamScreens'
import { arenaGuideDue, forgetArenaGuide, markArenaGuideSeen } from './ui/arenaGuideSeen'
import { replayOf } from './game/arenaGuideSeen'
import { arenaFormat, arenaPick, isArenaHubTab, isVersusEvent, keepArenaPick, preseason, stagePreseason, type ArenaHubTab } from './ui/arenaBits'
import { equippedLook, fakeGems, fetchGems, gemsFaked, gemsSignedIn, holdPromoDay, knownGems, livePromo, onGems, promoDay, stageCheckout, stageGems, stageRefusal, stageRunGems, takeCheckoutReturn, type CheckoutReturn } from './gems'
import { CHECKOUT_REFUSALS } from './game/gems'
import { runGemsLine } from './ui/gemBits'
import { GEM_PLAY, isGemPackId, promoOf } from './data/gems'
import { arenaSignedIn, awaitRpChange, fakeArena, keepArenaMatch, postPractice, type RpChange } from './arenaApi'
import { isFakeScenario } from './arena/fakes'
import { historyEntry } from './arena/history'
import { joinQueue, type QueueHandle, type QueueParty } from './arena/queue'
import { parseHeldVersus, versusReport, type HeldVersus, type VersusLeave } from './arena/report'
import { ARENA_RANKED, type MatchKind, type QueueKind } from './data/arenaRanked'
import { arenaResult } from './game/arenaRank'
import { dailyCoopChallenge, parseTeamSize } from './game/coopBoard'
import { isDifficulty, type Difficulty } from './game/difficulty'
import type { VersusHud } from './ui/versusHud'
import { arenaFxEvent, arenaFxStats, playBurst, resetArenaFx } from './render/arenaFx'
import { lookOf, setLooks, setLooksGame, setLocalLook } from './render/looks'
import { freeWearables, wearMemory } from './render/wearables'
import { COSMETIC_IDS, COSMETIC_SLOTS, isCosmeticId, parseLook, slotOf, withSkins, type Look, type CosmeticId, type CosmeticSlot } from './data/cosmetics'
import { isSkinId, SKIN_IDS, SKIN_LINES, SKINS } from './data/skinCatalog'
import { equip } from './arena/gemShop'
import { effectIn } from './data/arenaEffects'
import type { VersusTray } from './ui/versusTray'
import type { VersusTalk } from './ui/versusTalk'
import type { ArenaControls } from './ui/arenaControls'
import { VERSUS, VERSUS_PICKS, isVersusPick, type Team, type VersusPick } from './data/versus'
import { MAPS, type MapId } from './data/versusMaps'
import { ARENA_FORMAT_IDS, ARENA_FORMATS, parseArenaFormat, type ArenaFormat } from './data/arenaFormats'
import { formatPlays, rulesOf } from './game/versusRules'
import { type CoopSettings, parseLoadout, parseSettings, type CoopPick } from './coop/start'
import { countFinale, mythicalHunt } from './game/mythicalHunt'
import { jitGoesStale } from './staleJit'
import { MYTHICAL_PITY } from './data/waves'
import { holdTextForFonts } from './ui/fonts'

/** Fixed simulation step: the replays the ranking re-simulates count on it. */
const STEP = TICK

const canvas = document.querySelector<HTMLCanvasElement>('#game')!
const ui = document.querySelector<HTMLDivElement>('#ui')!
// A capture scene's ball clicks shut once the save holds the legend captured (its win is banked the frame it falls).
setCaptureOutcome((legend) => savedCapture(loadSave(), legend))
const ctx = context2d(canvas)
/** Invisible box CSS puts where the fixed joystick sits (corner, safe area); the stick is centered on it. */
const stickAnchor = h('div', { class: 'stick-anchor', 'aria-hidden': 'true' })
document.body.append(stickAnchor)
/** The anchor's center, measured once per layout (cleared on resize) and per settings (the buttons' side and the stick's place move it). */
let stickCenter: Vec | null = null
let stickSettings: Settings | null = null
/** Mouse and keyboard: the fixed stick gives its corner to the WASD keys (`ui/movePad.ts`), and a touch on a touchscreen laptop floats. Same query as the CSS. */
const finePointer = matchMedia('(hover: hover) and (pointer: fine)')
const fixedStickCenter = (): Vec | null => {
  if (settings().joystick !== 'fixed' || finePointer.matches) return null
  if (!stickCenter || stickSettings !== settings()) {
    stickSettings = settings()
    const r = stickAnchor.getBoundingClientRect()
    stickCenter = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
  }
  return stickCenter
}
const input = createInput(canvas, () => settings().controls, fixedStickCenter)
watchCursorMode(input)
readRunToasts(() => settings().runToasts)
/** Internal canvas size in world px. Shared by reference with the running game. */
const view = { w: 480, h: 270 }
/** CSS px per world px (integer in device px, see `fitView`). */
let cssScale = 4
/** Set when the canvas was cleared and must be redrawn even if the game is paused. */
let dirty = true

/** The canvas' fit for the viewport now, or null while the browser reports no screen to fit (`pickViewport`). */
const fitNow = () => {
  const visual = window.visualViewport
  const size = pickViewport(visual, { width: window.innerWidth, height: window.innerHeight })
  if (visual && size !== visual) canvasLosses.badViewport++
  return size && fitView(size.width, size.height, window.devicePixelRatio || 1)
}
const fitted = (fit: ReturnType<typeof fitView>) => fit.w === canvas.width && fit.h === canvas.height && fit.cssScale === cssScale

/**
 * Sizes the low-res canvas to the visible viewport. Runs on resize, rotation
 * and iOS toolbar changes (visualViewport), and only touches the canvas when
 * it isn't that size already, because resizing clears it. Compared with the
 * canvas itself, not `view`: a page that loads at 1920x1080 @1x fits the
 * starting `view` exactly, and the canvas stayed at the HTML default (300x150, top left).
 */
const resize = () => {
  syncLaunchGap()
  stickCenter = null
  // The HUD may have moved (a new viewport or UI size): re-measure it after layout (and after module init, so `run` exists by then).
  requestAnimationFrame(() => run && syncMarkerInsets())
  const fit = fitNow()
  if (!fit || fitted(fit)) return
  view.w = fit.w
  view.h = fit.h
  cssScale = fit.cssScale
  canvas.width = view.w
  canvas.height = view.h
  canvas.style.width = `${view.w * cssScale}px`
  canvas.style.height = `${view.h * cssScale}px`
  // One world pixel, for the UI's pixel frames (style.css turns it into #ui's zoomed px as `--px`).
  document.documentElement.style.setProperty('--world-px', `${Math.max(2, Math.round(cssScale))}px`)
  context2d(canvas)
  dirty = true
}
// Rotation often reports stale sizes in the same tick, so re-measure on the next frame too.
const scheduleResize = () => (resize(), requestAnimationFrame(resize))
window.addEventListener('resize', scheduleResize)
window.addEventListener('orientationchange', scheduleResize)
window.visualViewport?.addEventListener('resize', scheduleResize)
// Coming back to the app (iOS may lay it out again then without a resize) and once the page has loaded.
window.addEventListener('pageshow', scheduleResize)
window.addEventListener('load', scheduleResize)
resize()
// After a GPU reset every canvas comes back blank, cached art included: redraw it all, settings too
// (the frame held behind a menu as well: a paused run draws only when `dirty`).
canvas.addEventListener('contextrestored', canvasRestored)
onCanvasReset(() => {
  context2d(canvas)
  dirty = true
})
/**
 * Gives the game's canvas a new bitmap (setting its size, even to the same one, does) and draws
 * it again. A browser may keep showing the canvas' last picture once the bitmap behind it went
 * bad while the page was away: Firefox on Android, after its "Leave page?" was answered Stay,
 * showed a run's world frozen while the HUD (the minimap too) kept moving. A lost context
 * (`isContextLost`, where the browser has it) gets the same.
 */
const freshCanvas = () => {
  canvas.width = view.w
  canvas.height = view.h
  context2d(canvas)
  dirty = true
}
/** The last read of the game's canvas threw: it got a fresh one for that already. */
let gameUnreadable = false
/**
 * A run's world is drawn opaque, so its canvas read back clear (or not at all) right after a frame
 * means the bitmap behind it went: an iPhone (inside an app's webview, mid-run, nothing paused or
 * hidden) showed black everywhere but the minimap and the buttons, which live on their own canvas
 * and in the DOM. `checkCanvases` watches the caches, not this one, and Safari has no
 * `isContextLost` for 2D. Like the caches' watch, an unreadable canvas gets one fresh bitmap in a row.
 */
const checkGameCanvas = () => {
  if (!run || performance.now() - runDrawnAt > HELD_KEEP * 2) return
  const px = readPixels(ctx, view.w >> 1, view.h >> 1, 1, 1)
  if (px && px.data[3] === 255) return void (gameUnreadable = false)
  const again = !px && gameUnreadable
  gameUnreadable = !px
  if (again) return
  canvasLosses.wiped++
  freshCanvas()
}
// iOS Safari wipes the canvases without that event (`checkCanvases`): look every few seconds, and on coming back (below).
checkCanvases()
setInterval(() => {
  if (document.hidden) return
  checkCanvases()
  // No event says when a viewport misread on the way back comes right, and a canvas the wrong size hides the world and takes the touches with it.
  const fit = fitNow()
  if (fit && !fitted(fit)) {
    canvasLosses.badViewport++
    scheduleResize()
  }
  if (ctx.isContextLost?.()) freshCanvas()
  else checkGameCanvas()
}, 3000)

// Phones and iPads hold the caches under the compact budget and draw their caches smaller (`canvasRoom.compact`); computers under the full one.
const compact = compactDevice({ coarse: matchMedia('(pointer: coarse)').matches, ios: isIos(navigator.userAgent, navigator.maxTouchPoints), memoryGb: deviceMemory() })
setCanvasBudget(compact ? CANVAS_BUDGETS.compact : CANVAS_BUDGETS.full, compact)
/** Milliseconds between checks of the canvas budget (`holdCanvasBudget`); a burst of new canvases brings one forward. */
const BUDGET_CHECK = 2000
setInterval(() => {
  if (!document.hidden) holdCanvasBudget()
}, BUDGET_CHECK)

/**
 * A held frame (paused, a level-up, any menu over a run) draws only when something asks for it,
 * and iOS may throw away the one drawn as the page comes back from a locked screen: the game's
 * canvas then stayed blank behind the pause menu for good. So for `HELD_BACK` ms after coming
 * back it redraws every frame, and while held it redraws at least every `HELD_KEEP` ms.
 */
const HELD_BACK = 1500
const HELD_KEEP = 1000
/** When the page last came back into view (`performance.now()` ms). */
let backAt = -Infinity
/** When the run's frame was last drawn. */
let runDrawnAt = -Infinity

/**
 * Hidden outside co-op (a solo run paused, the lobby, a menu), the page lets go of what it can
 * build again: every cache of drawn canvases and the idle lazy art. A phone discards the
 * backgrounded tab with the most memory first, and a discarded tab reloads to the title, losing the
 * paused run; back in view, the frame draws them again (`cameBack`). Co-op skips it: it catches up
 * on its way back and shouldn't redraw everything meanwhile.
 */
const letGoWhileHidden = () => {
  resetCanvases()
  sweepArt(0)
}

/** The page is back in view (unlocked, another app or tab left): held input is let go, and sizes, caches and the frame are checked and drawn again. */
const cameBack = () => {
  backAt = performance.now()
  input.releaseOnReturn()
  scheduleResize()
  checkCanvases()
  freshCanvas()
}

/* ---------------- App state ---------------- */

type Run = {
  game: Game
  hud: Hud
  overlay: Screen | null
  /** Phase + offers snapshot the overlay was built for. */
  shown: { phase: Phase; offers: Player['offers'] } | null
  closeText: (() => void) | null
  /** ₽ of this run already in the wallet: a victory banks right away and again if the run goes on endless. */
  paid: number
  /** Noite das Bruxas candies of this run already in the save's jar, banked the same way. */
  candies: number
  /** Meltan's Hex Nuts of this run already in the save (`bankNuts`). */
  nuts: number
  /** True once the run's end was reported to analytics. */
  reported: boolean
  /** Missions as the run started, and what the run has recorded so far (see `recordProgress`). */
  missionsBefore: MissionStatus[]
  recorded: RunSummary | null
  unlocked: AchievementId[]
  /** What the run did for a Cosmog growing (`cosmogRunNote`), from its first record: a chip of the results. */
  cosmogNote?: CosmogNote | null
  /** What it did for its Pokémon's mastery: chips of the results. */
  masteryNote?: MasteryNote
  /** ₽ paid for missions and medals this run, and the reward eggs and bag items they gave. */
  reward: number
  rewardEggs: number
  rewardItems: BagItem[]
  /** Steps and eggs of this run already in the incubator. */
  hatchery: { steps: number; eggs: number }
  /** Eggs of this run (found or rewards) paid in ₽ because they didn't fit, for the results. */
  convertedEggs: ConvertedEggs
  /** The Pokédex as saved when the run began: banking folds the run's log into it, so banking twice changes nothing. */
  dexBase: Pokedex
  /** Everything the simulation took from the player, for the ranking to re-simulate (`game/replay.ts`). */
  recorder: Recorder
  /** Signed in: the run's start token and its result, once reported (see `rankRun`). */
  ranked: RankedRun | null
  rank: Promise<RankOutcome> | null
  /** The longest run on record before this one: beating it lights up the Share button. */
  bestBefore: number
  /**
   * A Desafio do dia run: its day, whether it started as the official attempt
   * (what the screen said; the API decides), and whether it's the attempt this
   * device keeps (`saveAttempt`). Null for any other run.
   */
  challenge: { day: DayKey; official: boolean; attempt: boolean } | null
  /** What the finale's mythical slot rolled, for `run_end`: who came, `none`, or null before the finale. */
  mythical: EnemyId | 'none' | null
  /** The supporter's companion walking along, drawn only (`render/companion.ts`). */
  companion: CompanionView | null
  /** Which sheets the run streams and keeps (`syncSprites`): its cast's windows, and what it keeps in every variant. */
  sprites: { needs: SpriteNeed[]; always: Dex[] }
  /** A co-op run: the client stepping it and what draws it (null solo). */
  coop: CoopRun | null
  /** A Dojo session (`game/training.ts`): never banked, ranked nor reported as a run (null otherwise). */
  training: DojoRun | null
  /** Hoopa's Rings (`game/rush.ts`): never banked, ranked nor reported as a run either (null otherwise). */
  rush: RushRun | null
  /** The first visit's training run (`startTutorial`): its coach and how it ends; never banked, ranked nor reported (absent otherwise). */
  tutorial?: TutorialShell
}

/** The shell's side of a training run: Rotom's coach, and the skip the pause menu's quit takes too. */
type TutorialShell = { coach: TutorialCoach; skip: () => void }

/** How a training run ended: played to its last line, or skipped at the furthest step it reached. */
type TutorialEnd = { how: 'finished' | 'skipped'; step: TutorialStepId }

/** The shell's side of a rush: its level and Pokémon (for Try again), and whether its end was banked (a record, Hoopa caught). */
type RushRun = { difficulty: Difficulty; starter: PlayableId; banked: { record: boolean; caught: boolean } | null }

/** The shell's side of a Dojo session: its panel, when it began and whether a build was saved, for its `dojo_end`. */
/** The Dojo's panel, or a Torre trial's screen in its place. */
type DojoPanel = Screen & { refresh?: () => void }
type DojoRun = { panel: DojoPanel; startedAt: number; saved: boolean }

/** Who trains at the Dojo when no trial plays: the Torre's Voltar comes back to them. */
let dojoPartner: PlayableId = 'charmander'

/** The Torre's sheet over the Dojo, its trials startable. */
const openTower = () => {
  const r = run
  if (!r?.training) return
  r.overlay?.dispose()
  r.overlay = pathSheet(ui, input, 'kubfu', { close: () => r.overlay === sheet && (r.overlay = null), start: (id) => void startDojo(TRIALS[id].starter, id) })
  const sheet = r.overlay
}

/**
 * A Torre trial won: into the save; returns a word on what it brought (Kubfu
 * joining, Urshifu's style, or, the last floor cleared again once Kubfu has
 * joined, its shiny one time in `KUBFU.shiny`, `retakeFloor`), or null.
 */
const bankTrial = (id: TrialId): string | null => {
  const saved = loadSave()
  const before = saved.paths.trials
  // A tower climbed for the first time becomes the style Urshifu wears.
  const tower = TOWERS.find((tw) => tw === id && !before.includes(tw)) ?? null
  const retake = retakeFloor(saved.paths, id, 'kubfu' in saved.shinyStarters, Math.random())
  updateSave((s) => ({ ...s, paths: { ...s.paths, trials: clearTrial(s.paths.trials, id), ...(tower && { style: tower }), ...(retake?.outcome === 'shiny' && { kubfuShiny: true }) } }))
  void syncSave()
  const after = loadSave().paths.trials
  const m = t().paths.tower
  if (retake) return retake.outcome === 'shiny' ? t().quests.hunt.shinyGift(LEGENDS.kubfu.name) : t().quests.hunt.again(LEGENDS.kubfu.name)
  if (!kubfuJoined(before) && kubfuJoined(after)) return m.kubfu
  return tower && after.includes(tower) ? m.urshifu(m.styles[tower]) : null
}

/**
 * The shell's side of a co-op run. `r.game` is the runner's (confirmed) game;
 * everything drawn and shown reads `view.game`, a copy with this player as
 * "the player" where prediction puts it (`coop/view.ts`).
 */
type CoopRun = {
  client: CoopClient
  runner: Runner
  view: DrawView
  prediction: Prediction
  /** What steps the run: the stick and buttons in, the lockstep out (`coop/driver.ts`). */
  driver: CoopDriver
  /** Everything co-op shows over the run: the team's cards, the connection, the spectator camera, the end (`ui/teamLayer.ts`). */
  team: TeamLayer
  /** The co-op menu is open (the run goes on; the stick reads still). */
  menu: boolean
  /** Banked at the victory and at the end (deltas; `coop/bank.ts` keeps it to once). */
  banked: { victory: boolean; over: boolean }
  /** "Jogar de novo" was pressed: the host starts the next run as soon as everyone online is ready. */
  again: boolean
  /** This screen's own shake (`coop/shake.ts`): a teammate's hit or move never shakes it. */
  shake: ScreenShake
  /** The run's link and pacing numbers (the client's, kept from the run's start: the next run's `start` makes new ones). */
  net: NetStats
  /**
   * A Versus match: its HUD, pick tray and social layer (quick chat, pings, the vote, the scoreboard), whether it plays on the in-page relay (against bots), whether its end went to
   * analytics, where it came from (`kind`: practice against bots, a public queue's, a friends' room) and, for a ranked one,
   * the RP its end moved once the API rated it. Null in a co-op run.
   */
  versus: { ui: ArenaMode; hud: VersusHud; tray: VersusTray; talk: VersusTalk; controls: ArenaControls; local: boolean; reported: boolean; kind: MatchKind; rp: Promise<RpChange | null> | null } | null
}

let screen: Screen | null = null
let run: Run | null = null

/**
 * The game as this player sees it: solo the run's; co-op the draw copy, whose
 * "player" is this client (the runner's game has slot 0 as `g.player`, which
 * `playerForm`, `heldMega`, `gameSpecial` and the like read).
 */
const shownGame = (r: Run) => (r.coop ? r.coop.view.game : r.game)
/** Special attack press (Space, touch button, gamepad A), consumed by the next simulation step. */
let specialQueued = false
/** Mega Evolution press (E, the Mega button, gamepad Y), consumed like the special. */
let megaQueued = false
/** A TERA press waiting for the next step (`game/tera.ts`). */
let teraQueued = false
/** Manual move press (Shift, the lunge button, gamepad X) for Quick Attack, U-turn, Flame Charge…, consumed like the special. */
let lungeQueued = false
/** The meadow with wandering Pokémon behind every menu. Lives across screens, so it never pops. */
const scene = createTitleScene(Date.now())

/** Lobbies that met the partner so far: only the latest one may send it away (the next title is built before the last one goes). */
let meetings = 0

/** The title's handle on its world: the top-down meadow behind the rest screen and the lobby, its partner hopping through it on a trip with the supporter's companion. */
const meadow: Meadow = {
  meet: (partner) => {
    const id = ++meetings
    meetPartner(scene, partner, runCompanion({ x: 0, y: 0 }), lobbyCosmog())
    return () => void (id === meetings && meetPartner(scene, null))
  },
  visit: (to, instant) => {
    // 1 visit in 20 from afar, the counter looks empty: Kecleon is camouflaged until talked to (`ShopPlaza.reveal`).
    const offView = Math.abs(scene.plaza.x - (scene.cam.x + view.w / 2)) > view.w / 2 + 60
    scene.plaza.hidden = to === 'plaza' && (devSurprise || (offView && Math.random() < 1 / 20))
    devSurprise = false
    scene.plaza.focus = 0
    visitPlaza(scene, to, view.w, view.h, instant)
  },
  at: () => sceneAt(scene),
  draw: (draw, dt, w, h, covers, sky) => {
    stepNewYear(dt, sky.ready)
    scene.party = newYearParty()
    stepTitleScene(scene, dt, w, h, covers ?? undefined)
    drawTitleScene(draw, scene, w, h, covers !== null)
    drawNewYear(draw, w, h, scene.time, sky.top, sky.floor)
    drawPartyEmotes(draw, scene)
  },
  scale: () => cssScale,
}

/** Dev: the plaza's building level (`ps.plaza(n)`), over the shop's own. */
let devPlazaLevel: ShopLevel | null = null
/** Dev: the next trip to the plaza finds the counter empty (`ps.surprise()`). */
let devSurprise = false
/** The save's shop level, read when the lobby opens and when the shop grows (not from storage every frame). */
let shopLevel: ShopLevel = loadSave().shop.level
/** The Kecleon plaza's level: the shop's expansion, or the dev's override. */
const plazaLevel = (): ShopLevel => devPlazaLevel ?? shopLevel

/** Whether the last run beat Mewtwo, for Kecleon's congratulations at the next visit (said once). */
let wonLastRun = false

/** The plaza as the shop's panel drives it: the camouflaged Kecleon, the building growing, the camera leaning to a shopkeeper. */
const shopPlaza: ShopPlaza = {
  hidden: () => scene.plaza.hidden,
  reveal: () => revealShopkeeper(scene),
  grew: (level) => {
    shopLevel = level
    devPlazaLevel = null
    celebrateShop(scene, level)
  },
  lookAt: (keeper) => (scene.plaza.focus = keeper === 'purple' ? 1 : keeper === 'meowth' ? 'caravan' : keeper === 'stall' ? 'stall' : 0),
}

/** Dev: the festival's plaza stage (`ps.festival('stage', n)`), shown as if the festival ran whatever the day. */
let devPlazaStage: PlazaStage | null = null
const isPlazaStage = (n: unknown): n is PlazaStage => n === 0 || n === 1 || n === 2 || n === 3 || n === 4

/**
 * The Festival da Praça on the plaza, from the pot the festival already
 * fetched (`festivalView`; stage 0 while none is known): the fountain from the
 * day before a festival (`festivalAnnounced`), the plaque and the Lantern Festival by the pot's stage while it runs.
 */
const plazaFestival = (): PlazaFestival => {
  if (devPlazaStage !== null) return { fountain: true, stage: devPlazaStage, running: true }
  const view = festivalView()
  return { fountain: festivalAnnounced(view.day) !== null, stage: view.running ? view.stage : 0, running: view.running }
}

/** Who comes by the plaza (Meowth's caravan, a seasonal stall, the golden statue) and the festival's fountain, worked out about once a second. */
let visitorsAt = -1
const refreshVisitors = (now: number) => {
  if (now - visitorsAt < 1000 && visitorsAt >= 0) return
  visitorsAt = now
  const next = plazaVisitors(loadSave())
  const was = scene.plaza.visitors
  if (next.caravan !== was.caravan || next.stall !== was.stall || next.statue !== was.statue) scene.plaza.visitors = next
  const fest = plazaFestival()
  const had = scene.plaza.festival
  if (fest.fountain !== had.fountain || fest.stage !== had.stage || fest.running !== had.running) scene.plaza.festival = fest
}

/** The shop over the plaza; `close` leaves it (and `?loja` behind); `shelf` opens on Meowth's caravan or a seasonal stall's shelf; `festival` swaps it for the festival's sheet, `boutique` walks over to Leavanny's. */
const openShop = (close: () => void, shelf?: VisitorShelf, festival?: () => void, boutique?: () => void) => {
  const won = wonLastRun
  wonLastRun = false
  const leave = () => {
    if (new URLSearchParams(location.search).has(SHOP_PARAM)) history.replaceState(null, '', location.pathname)
    close()
  }
  // Its own chunk, like the Boutique's.
  return lazyScreen(
    ui,
    () => import('./ui/shop'),
    (m) => m.shop(ui, input, { plaza: shopPlaza, wonLastRun: won, shelf, festival, boutique, close: leave }),
    leave,
  )
}

/** What a gem pack's checkout came back with (`?gems=<ref>`, and `&cancel=<pack>` when given up), for the Boutique's Loja to open on. */
let boutiqueCheckout: CheckoutReturn | null = null

/** The item the Boutique opens on, once: a skin on Skins (the partner select's skins row), anything else chosen on the Loja (the results' gem line). */
let boutiqueItem: CosmeticId | null = null

/** Leavanny's Boutique over the plaza's north-west (`ui/boutique.ts`); closing it leaves `?boutique` behind too. */
const openBoutiqueSheet = (close: () => void, tab: BoutiqueTab) => {
  const checkout = boutiqueCheckout
  const item = boutiqueItem
  boutiqueCheckout = null
  boutiqueItem = null
  lobbyPress('boutique')
  const leave = () => {
    if (new URLSearchParams(location.search).has(BOUTIQUE_PARAM)) history.replaceState(null, '', location.pathname)
    close()
  }
  // Its own chunk (the gem shop's pages, the previews' wearables): most players never open it.
  return lazyScreen(
    ui,
    () => import('./ui/boutique'),
    (m) => m.openBoutique(ui, input, { tab, checkout, item, signIn: accountsEnabled ? (on) => askAccount('boutique', { to: 'boutique', tab: on }, () => showBoutique(on)) : null, pick: arenaStart(), keepPick: keepArenaPick, close: leave }),
    leave,
  )
}

/**
 * The Boutique without the walk (the Arena's gem chip and Loja, the Trainer
 * Card's look, `?boutique`, a checkout's return): the lobby lands on the
 * plaza's north-west with the sheet open on `tab`; leaving it calls `back`
 * when given (where it came from), else pans home. `checkout`: the
 * `?gems=<ref>` the Loja waits on (or, given up, offers again); `item`, the skin Skins opens on or the item the Loja shows chosen.
 */
const showBoutique = (tab: BoutiqueTab, back?: () => void, checkout: CheckoutReturn | null = null, item: CosmeticId | null = null) => {
  boutiqueCheckout = checkout
  boutiqueItem = item
  showTitle({ shop: tab === 'shop' ? 'boutique' : tab, instant: true, ...(back && { back }) })
}

/** The Laboratório's sheet over the meadow; its Pokédex comes back to it. */
const openLabSheet = (close: () => void) =>
  lazyScreen(ui, () => import('./ui/lab'), (m) => m.openLab(ui, input, { close, pokedex: () => setScreen(pokedexScreen(ui, input, () => showTitle({ shop: 'lab', instant: true }), showPcBox)) }), close)

const queueMega = () => {
  unlockAudio()
  if (run?.game.phase === 'playing') megaQueued = true
}

const queueTera = () => {
  unlockAudio()
  if (run?.game.phase === 'playing') teraQueued = true
}

/** The player's name right now: its stage's, or its Mega form's while that lasts. */
const playerName = (g: Game) => (localPlayer(g).mega.active > 0 && heldMega(g)?.name) || playerForm(g).name

/** Classes every screen shares, which say nothing about which one it is. */
const SCREEN_CLASSES = new Set(['screen', 'shell', 'dim', 'pop', 'hidden'])

// A bug report says what's on screen: the screens stacked up (the form itself aside) and the run, as plain numbers.
/** Frame pacing, for the crash watch and the run's summary on `run_end`. */
const frames = frameStats()

describeWith(() => {
  const view = [...ui.querySelectorAll(':scope > .screen:not(.bug-screen)')].map((el) => [...el.classList].filter((c) => !SCREEN_CLASSES.has(c)).join('.')).join(' > ')
  // The canvases the caches hold (`heldCanvases`) stand for the report's canvas memory.
  const memory = sampleMemory()
  const perf = { canvases: memory.canvases, canvasMb: memory.canvasMb, peakCanvases: memory.peakCanvases, peakCanvasMb: memory.peakCanvasMb, frameMs: recentFrameMs(frames), ...canvasLosses }
  const played = { last: input.lastKind(), pads: input.pads() }
  const g = run && shownGame(run)
  if (!g || g.phase === 'gameover' || g.phase === 'victory') return { view, run: null, perf, memory, input: played }
  const boss = g.bossId === null ? undefined : g.enemies.find((e) => e.id === g.bossId)
  return {
    view,
    perf,
    memory,
    input: played,
    run: {
      partner: localPlayer(g).starter,
      form: playerName(g),
      difficulty: g.difficulty,
      time: Math.floor(g.time),
      played: Math.floor(g.now),
      level: localPlayer(g).level,
      phase: g.phase,
      biome: localPlayer(g).biome,
      enemies: g.enemies.length,
      projectiles: g.attacks.length + g.hazards.length,
      wave: EVENTS[g.nextEvent - 1]?.kind ?? '',
      boss: boss?.kind ?? '',
      place: g.rift.arena ? `rift:${g.rift.arena.legend}` : (g.place.inside?.id ?? ''),
      act: g.rift.arena?.domain?.act ?? '',
    },
  }
})

/** The player's cry right now: its Mega form's own while that lasts. */
const playerCry = (g: Game) => cryUrl(playerDex(g), localPlayer(g).mega.active > 0 ? heldMega(g)?.form : undefined)

const queueSpecial = () => {
  unlockAudio()
  if (run?.game.phase === 'playing') specialQueued = true
}

const queueLunge = () => {
  unlockAudio()
  if (run?.game.phase === 'playing') lungeQueued = true
}

/** The sign-in choice open over the screen on show (`askAccount`): a new screen takes it down. */
let asking: Screen | null = null

/**
 * Asks a guest for an account over the screen on show (`askSignIn`), which
 * stays as it was: `why` picks the line on what the account is for there,
 * `place` where a provider's round trip lands (`reopenAfterSignIn`; null, the
 * lobby), and `done` what the screen does once in by email, in place.
 */
const askAccount = (why: keyof Messages['account']['ask']['why'], place: SignInPlace | null, done?: () => void) => {
  asking?.dispose()
  asking = askSignIn(ui, input, { why: t().account.ask.why[why], place, back: () => (asking = null), done: () => ((asking = null), done?.()) })
}

const setScreen = (next: Screen | null) => {
  hideSiteLink()
  asking?.dispose()
  asking = null
  screen?.dispose()
  screen = next
  coopShown = null
  if (coopQueueShown !== next) coopQueueShown = null
  syncPresence()
}

/** Set by the title's "press start": the music waits for it, even where the browser would autoplay. */
let pressedStart = false

/**
 * Title screen. `intro` shows the blinking "press start" first (boot, PWA launch, not back from signing in);
 * coming back from the starter select goes straight to the lobby. `focus` is what the lobby highlights (JOGAR by default).
 */
const showTitle = (opts: { intro?: boolean; focus?: LobbyFocus; shop?: ShopTrip; shelf?: VisitorShelf; instant?: boolean; back?: () => void } = {}) => {
  endRun()
  // Back from a run, the meadow's and the plaza's sheets start streaming again now, not at the next sync.
  syncSprites()
  shopLevel = loadSave().shop.level
  // A newer build went live during the run (see `watchDeploys`): back in the lobby, with the run banked, ranked and its crash watch cleared, is the moment to load it
  // (not while a co-op room still holds this player: leaving it comes back here).
  if (reloadForDeploy && !inCoopRoom()) return location.reload()
  // On an engine whose optimized code outlives a run (`staleJit.ts`), the next run gets a fresh page too.
  if (ranOnStaleJit && !inCoopRoom()) return reloadFresh()
  // Every Play in the lobby (the partner select, the challenge, a hatch, a shiny pick) finds its ticket in hand.
  prefetchRun()
  prefetchRun(challengeToday().day)
  if (opts.intro) firstStep('intro')
  setScreen(
    titleScreen(ui, input, {
      play: () => playFromLobby(),
      partner: () => showMenu(),
      legends: () => showMenu(loadSave().partner, 'legends'),
      modes: (focus, shown) => openGameModes(ui, input, { current: loadLobbyMode(), shown, onPick: (id) => (saveLobbyMode(id), showTitle({ focus: 'play' })), close: () => showTitle({ focus }) }),
      // A device that never played: "press start" goes straight into its first run (or, in the onboarding's arm `tour`, Rotom's welcome first).
      start: opts.intro && firstRun() ? () => ((pressedStart = true), startFirstRun()) : undefined,
      challenge: () => showChallenge(),
      incubator: () => showIncubator(() => showTitle({ focus: 'eggs' })),
      gifts: showGifts,
      missions: () => showMissions(),
      // Back home after the first partner pick's run (arm `tour`): the lobby tour, once the lobby is laid out (not on a trip to a shop).
      ready: () => ((pressedStart = true), firstStep('lobby'), hideInAppHint(), !opts.shop && queueTour()),
      // The language may change inside Settings, so closing them rebuilds the title on the same entry.
      settings: (focus) => openSettings(ui, input, () => showTitle({ focus }), lobbyReplay()),
      news: (focus) => newsScreen(ui, input, () => showTitle({ focus })),
      // Closed unanswered, the lobby highlights the survey's clipboard; answered, it's gone and JOGAR is.
      survey: () => surveyScreen(ui, input, () => showTitle({ focus: 'survey' })),
      designSurvey: () => designSurveyScreen(ui, input, () => showTitle({ focus: 'survey' })),
      install: (offer, focus) => installNudgeScreen(ui, input, offer, () => showTitle({ focus })),
      mastery: (news, focus) => masteryNewsScreen(ui, input, news, () => showTitle({ focus })),
      supportAsk: (milestone, focus) => supportAskScreen(ui, input, milestone, () => showTitle({ focus })),
      // Ver ofertas lands in the Boutique's Loja, whose back comes home to the lobby.
      campaign: (promo, how, focus) => campaignScreen(ui, input, promo, how, { offers: () => showBoutique('shop'), close: () => showTitle({ focus }) }),
      xmasPromo: (origin, focus) => xmasPromoScreen(ui, input, origin, () => showTitle({ focus })),
      natal: (focus, from) => openNatal(ui, input, () => showTitle({ focus }), from),
      sleigh: (close, from) => openNatal(ui, input, close, from),
      natalTrailer: (focus) => natalScreen(ui, input, () => showTitle({ focus })),
      // Natal's Saco do Delibird and Meta da comunidade (its Hoje card), over the title; its stall button goes to Delibird's shelf at the plaza.
      natalSack: (focus) => natalEconomyScreen(ui, input, { gifts: showGifts, ...(stallSelling() === 'christmas' ? { stall: () => showTitle({ shop: 'shop', shelf: 'stall' }) } : {}), close: () => showTitle({ focus }) }),
      halloween: (focus) =>
        halloweenScreen(ui, input, {
          gifts: showGifts,
          support: () => setScreen(supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: () => showTitle({ focus }) }, null)),
          close: () => showTitle({ focus }),
        }),
      discord: (focus) => discordScreen(ui, input, () => showTitle({ focus })),
      pokedex: (focus) => pokedexScreen(ui, input, () => showTitle({ focus }), showPcBox),
      combos: (focus) => comboAlbum(ui, input, () => showTitle({ focus })),
      // Over the Kecleon plaza; closing it leaves `?loja` behind too.
      mart: openShop,
      // The camera leans to the plaza's fountain while the sheet is open.
      festival: (close, tab) => {
        scene.plaza.focus = 'fountain'
        return openFestival(ui, input, () => ((scene.plaza.focus = 0), close()), tab)
      },
      boutique: openBoutiqueSheet,
      gems: () => showBoutique('shop'),
      carpentry: (close) => lazyScreen(ui, realmMode, (m) => m.openCarpentry(ui, input, { close, signIn: accountsEnabled ? () => askAccount('carpentry', { to: 'carpentry' }) : null }), close),
      lab: openLabSheet,
      trainer: trainerCard,
      ranking: rankingEnabled ? (focus) => rankingScreen(ui, input, () => showTitle({ focus }), { difficulty: loadSave().difficulty, mode: runMode(loadSave().partner) }) : undefined,
      ideas: rankingEnabled ? (focus) => suggestionsScreen(ui, input, () => showTitle({ focus })) : undefined,
      supporters: (focus, open) => supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: () => showTitle({ focus }) }, open),
      invites: (focus) => invitesScreen(ui, input, () => showTitle({ focus })),
      coop: coopUrl() ? () => enterCoop({ room: null, invitedBy: null }) : undefined,
      realm: realmUrl() ? () => enterRealm(null) : undefined,
      realmFriends: realmUrl() ? realmFriendsNow : undefined,
      realmCrowd: realmUrl() ? realmCrowdNow : undefined,
      realmErrands: realmUrl() ? realmErrandsNow : undefined,
      arena: () => showArena(),
      dojo: () => showDojo(),
      meadow,
    }, opts),
  )
  // Inside an app's browser: over the intro, the way to a real one to sign in and keep the progress (the lobby takes it down; closed once, gone for the visit).
  const app = hostApp()
  if (app && opts.intro && screen) showInAppHint(screen.el, app)
  // Signed in from a screen over the lobby with no @handle yet: the profile editor, now the lobby shows (`askProfile`).
  if (!opts.shop && !opts.intro) later(askProfile)
}

/** The Trainer Card over the lobby. Closing rebuilds the title on `focus`, so a sign in's merged save shows up on the Trainer chip. */
const trainerCard = (focus: LobbyFocus) =>
  trainerCardScreen(
    ui,
    input,
    {
      supporters: (back) => supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: back }, null),
      locker: () => showBoutique('locker', () => showTitle({ focus })),
      book: realmUrl() ? (back) => lazyScreen(ui, realmMode, (m) => m.openRealmBook(ui, input, { close: back }), back) : null,
    },
    () => showTitle({ focus }),
  )

/**
 * Back from signing in (a provider's round trip, the tab a portal's frame
 * opened): the screen the sign in began on (`signInPlace.ts`), closing to
 * the lobby as it does from there.
 */
const reopenAfterSignIn = (place: SignInPlace) => {
  if (place.to === 'boutique') return showBoutique(place.tab)
  if (place.to === 'arena') return showArenaHub(place.tab)
  if (place.to === 'carpentry' || place.to === 'festival') return showTitle({ shop: place.to, instant: true })
  if (place.to === 'trainer') return setScreen(trainerCard('trainer'))
  if (place.to === 'friends') return showFriends(() => showTitle({ focus: 'friends' }))
  if (place.to === 'invites') return setScreen(invitesScreen(ui, input, () => showTitle({ focus: 'invite' })))
  if (place.to === 'ideas') return setScreen(suggestionsScreen(ui, input, () => showTitle({ focus: 'ideas' })))
  setScreen(supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: () => showTitle({ focus: 'hall' }) }))
}

/**
 * Dev: `ps.onboarding('reset')` plays the first visit again on a save that has runs: the runs banked so far count as none
 * (and an account as none) until the page reloads. Null otherwise.
 */
let devFirstRuns: number | null = null

/** The save's banked runs, as the first visit's rules count them (`devFirstRuns`). */
const firstRuns = () => loadSave().achievements.lifetime.runs - (devFirstRuns ?? 0)

/** No run finished on this device and no account linked to it: the next Play is the first run (`startFirstRun`). */
const firstRun = () => firstRunDue(firstRuns(), devFirstRuns === null && accountUserId() !== null)

/** Dev: `ps.onboarding('installed')` plays this page as the installed app (`runningInstalled`) until a reload. */
let devInstalled = false

/** The installed app asks "Já joga?" before a first run (`installedGate`): its storage is its own, so an existing player's device looks new there. */
const installedAsk = () => accountsEnabled && (devInstalled || runningInstalled())

/**
 * The first run's Play ("press start", or JOGAR on a device that never played). Opened as the installed app,
 * "Já joga?" first (`showInstalledAsk`). In the onboarding's arm
 * `tour` (`firstTime.ts`), Rotom's welcome first, then the first partner pick (where a reload after the
 * welcome lands too); otherwise the fast lane: the saved partner (Charmander on a new save) on the saved
 * difficulty (Normal), past the gate and the partner select.
 */
const startFirstRun = () => {
  const s = firstTime()
  const next = nextFirst(s, installedAsk())
  if (next === 'installed') return showInstalledAsk()
  if (next === 'welcome') return showWelcome()
  if (next === 'partner') return showFirstPartner(s.tutorial?.how === 'finished')
  firstStep('play')
  onboardingStep('fastLane')
  void startRun(loadSave().partner)
}

/**
 * "Já joga?" (`installedGate`): signing in leaves the A/B test (`signedInLeaves`, an existing player isn't a new
 * device's onboarding) and lands in the lobby with the account's save; "Sou novo aqui" draws an arm if the device has
 * none (a sign in given up) and goes on to the first run's way. Back returns to the intro.
 */
const showInstalledAsk = () => {
  onboardingStep('installedAsked')
  setScreen(
    installedGate(ui, input, {
      play: () => showTitle({ focus: 'play' }),
      fresh: () => {
        onboardingStep('installedNew')
        updateFirstTime((s) => ({ ...enrol(s, true, false, Math.random()), fresh: true }))
        startFirstRun()
      },
      back: () => showTitle({ intro: true }),
      signingIn: () => {
        firstGate('signIn')
        onboardingStep('installedSignIn')
        updateFirstTime(signedInLeaves)
      },
    }),
  )
}

/** Rotom's welcome (arm `tour`): "Me mostra!" plays the training run, "Já sei jogar" goes to the partner pick. Answered, a reload goes to the pick. */
const showWelcome = () => {
  firstStep('welcome')
  onboardingStep('welcomeShown')
  const answered = () => updateFirstTime((s) => ({ ...s, welcome: true }))
  setScreen(
    welcomeScreen(ui, input, {
      show: () =>
        later(() => {
          answered()
          playTutorial((end) => {
            updateFirstTime((s) => ({ ...s, tutorial: end }))
            showFirstPartner(end.how === 'finished')
          })
        }),
      knows: () =>
        later(() => {
          answered()
          onboardingStep('welcomeKnows')
          showFirstPartner(false)
        }),
    }),
  )
}

/**
 * The training run (`startTutorial`), measured: its loading, frame and clock aren't the first run's
 * (`holdRunSteps`), and its start and end are first-visit steps and moments. `then` gets how it ended.
 */
const playTutorial = (then: (end: TutorialOutcome) => void) => {
  setScreen(null)
  holdRunSteps(true)
  firstStep('tutorial')
  onboardingStep('tutorialStarted')
  startTutorial((end) => {
    holdRunSteps(false)
    firstStep('tutorialEnd')
    onboardingStep(end.how === 'finished' ? 'tutorialFinished' : 'tutorialSkipped')
    then(end)
  })
}

/** The first partner pick (arm `tour`): every starter; the pick becomes the partner and plays the first run, as the fast lane would. */
const showFirstPartner = (afterTutorial: boolean) => {
  endRun()
  firstStep('partner')
  const partner = loadSave().partner
  const initial: StarterId = STARTER_IDS.find((id) => id === partner) ?? 'charmander'
  setScreen(
    firstPartnerScreen(ui, input, {
      initial,
      afterTutorial,
      pick: (id) => {
        updateFirstTime((s) => ({ ...s, partner: true }))
        firstStep('play')
        onboardingStep('partnerPicked')
        setTimeout(() => void startRun(id), 250)
      },
    }),
  )
}

/** Set while the lobby tour runs, so a lobby rebuilt under it doesn't start a second one. */
let touring = false

/**
 * The lobby tour, once this lobby is laid out, when it's due (`tourDue`: the first lobby after the first partner pick's run).
 * True when it's coming (or running): the lobby then opens no survey or install offer over it.
 */
const queueTour = (): boolean => {
  if (touring) return true
  if (!tourDue(firstTime(), firstRuns())) return false
  requestAnimationFrame(() => {
    if (touring || run || !screen?.el.classList.contains('title-home')) return
    playTour(false)
  })
  return true
}

/**
 * The lobby tour over the lobby on screen, and the `onboarding` event as it ends. `replay`: Settings' "Rever tutorial"
 * offered it again, which leaves the device's onboarding as it was.
 */
const playTour = (replay: boolean) => {
  touring = true
  showLobbyTour((end) => {
    touring = false
    const how = end?.how ?? 'done'
    const s = replay ? firstTime() : updateFirstTime((s) => ({ ...s, tour: how }))
    onboardingStep(how === 'done' ? 'tourDone' : 'tourSkipped')
    track('onboarding', { arm: s.arm, how, stop: end?.stop ?? null, tutorial: s.tutorial?.how ?? 'none', replay: replay ? 1 : 0 })
  })
}

/** Settings' "Rever tutorial" away from a run (`replayOf('lobby')`): the training run and the lobby tour, as ever. */
const lobbyReplay = () => (replayOf('lobby') === 'tour' ? { tutorial: replayTutorial } : {})

/** Settings' "Rever tutorial" (any device, any arm): the training run again, then the lobby with its tour. */
const replayTutorial = () =>
  later(() =>
    playTutorial(() => {
      showTitle({ focus: 'play' })
      playTour(true)
    }),
  )

/**
 * JOGAR: the first run starts at once (`startFirstRun`); after it, a guest sees the sign-in gate
 * now and then (`guestGateDue`: not again for a while after "Jogar como
 * convidado"), never inside an app's browser, where Google won't sign in; then the partner select.
 */
const playFromLobby = () => {
  if (firstRun()) return startFirstRun()
  firstStep('play')
  if (!accountsEnabled || accountState().kind !== 'guest') return showMenu()
  if (hostApp()) {
    onboardingStep('gateSkipped')
    return showMenu()
  }
  return guestGateDue(guestChosenAt(), Date.now()) ? showPlayGate() : showMenu()
}

/** Sign in or play as a guest, asked when a guest taps Play. */
const showPlayGate = () => {
  firstStep('gate')
  setScreen(
    playGate(ui, input, {
      play: () => (firstGate('signIn'), showMenu()),
      guest: () => (firstGate('guest'), rememberGuest(), onboardingStep('gateGuest'), showMenu()),
      back: () => (firstGate('back'), showTitle({ focus: 'play' })),
      signingIn: () => firstGate('signIn'),
    }),
  )
}

/** The partner select; its top bar leads back to the title, to the Poké Mart (the wallet) and to Settings, which come back to it on the same Pokémon. */
const showMenu = (initial: PlayableId = loadSave().partner, tab?: 'legends') => {
  endRun()
  firstStep('select')
  prefetchRun()
  const select = starterSelect(ui, input, {
    pick: (id) => setTimeout(() => void startRun(id), 250),
    back: () => showTitle({ focus: 'play' }),
    mart: () => showShop(),
    settings: () => setScreen(openSettings(ui, input, () => showMenu(select.selected()), lobbyReplay())),
    incubator: () => showIncubator(() => showMenu(select.selected())),
    // A skin not owned yet: the Boutique's Skins on it, then back here on the same Pokémon.
    boutique: (skin) => showBoutique('skins', () => showMenu(select.selected()), null, skin),
    rush: (id, difficulty) => setTimeout(() => void startRushRun(id, difficulty), 250),
  }, initial, tab ? { tab } : undefined)
  setScreen(select)
}

/**
 * A solo run's looks (and the Dojo's, `render/looks.ts`): this player's own
 * in seat 0, as the account wears and owns it. The shop's answers reach it
 * mid-run (`onGems`); co-op and the Arena take each seat's from the room.
 */
const wearOwnLook = () => {
  setLooksGame(null)
  setSeatPatterns([])
  setLooks([parseLook(equippedLook())])
}

onGems(() => {
  if (run && !run.coop) setLooks([parseLook(equippedLook())])
})

/** A game ended: its looks and their effects go (the next one dresses again). */
const takeOffLooks = () => {
  resetArenaFx()
  setLooks([])
  setSeatPatterns([])
  setLooksGame(null)
}

/** Cosmog or Cosmoem while one grows (the legend paths), to float beside the partner on the lobby's trips (its sprites start loading); null when none does. */
const lobbyCosmog = (): CompanionView | null => {
  const stage = cosmogStage(loadSave().paths.cosmog)
  if (!stage) return null
  const dex = COSMOG_DEX[stage]
  void loadSpecies(dex).catch(() => {})
  return createCompanion(dex, false, { x: 0, y: 0 })
}

/** The save's companion for a run starting now, if the account's tier still allows it (`knownTier`; its sprites start loading). */
const runCompanion = (at: Vec): CompanionView | null => {
  const save = loadSave()
  const c = save.companion
  if (!c || !canWalkWith(save, c, knownTier(save))) return null
  const { dex } = companionForm(c.id)
  void (c.shiny ? preloadShinies([dex]) : loadSpecies(dex)).catch(() => {})
  return createCompanion(dex, c.shiny, at, companionSparkles(save, c.id))
}

/** The shop from the partner select's wallet: straight to the plaza, and back to the select. */
const showShop = () => showTitle({ shop: 'shop', instant: true, back: () => showMenu() })

/** The Caixa do PC (from the Pokédex); its Trainer Card stands the last Pokémon played beside the trainer. */
const showPcBox = (back: () => void) =>
  pcBoxScreen(ui, input, { onClose: back, trainerCard: (close) => sharePreview(ui, input, trainerShare(loadSave().partner), close) }, loadSave().style.equipped.wallpaper)

const showMissions = () => setScreen(missionsScreen(ui, input, () => showTitle({ focus: 'missions' })))

/**
 * The lobby tour (`ui/lobbyTour.ts`): the lobby comes up (JOGAR highlighted, its pop-ups held back) and Rotom
 * points at its stops; `done` runs once it ends or is skipped, with how and the stop it ended on.
 */
const showLobbyTour = (done: (end: LobbyTourEnd) => void) => {
  startLobbyTour(ui, input, done)
  showTitle({ focus: 'play' })
}

/**
 * The Desafio do dia's screen (from the title), on its solo or co-op side; its boards open over it and come back to it.
 * Its co-op side goes into co-op (past co-op's door) with the Desafio co-op do dia on.
 */
const showChallenge = (side: ChallengeSide = 'solo') => {
  endRun()
  prefetchRun(challengeToday().day)
  const boards = rankingEnabled || coopBoardsFaked()
  setScreen(
    challengeScreen(
      ui,
      input,
      {
        play: (c, official) => setTimeout(() => void startRun(c.starter, { challenge: c, official }), 250),
        board: rankingEnabled ? () => setScreen(rankingScreen(ui, input, () => showChallenge(), { challenge: true })) : undefined,
        coop: coopUrl() ? () => enterCoop({ room: null, invitedBy: null, challenge: true }) : undefined,
        coopBoard: boards ? (size) => setScreen(rankingScreen(ui, input, () => showChallenge('coop'), { challenge: true, coop: { size } })) : undefined,
        onClose: () => showTitle({ focus: 'challenge' }),
      },
      side,
    ),
  )
}

/** Today's challenge again (Try again after one): practice now, unless the attempt didn't count (a quit in the first minute). */
const replayChallenge = () => {
  const c = challengeToday()
  return startRun(c.starter, { challenge: c, official: nextIsOfficial(c.day, loadAttempt(), null) })
}

/** What a hatch scene's "Jogar com" does: a solo run, unless the incubator was opened from a co-op room. */
type PlayHatched = (id: HatchlingId) => void
const playSolo: PlayHatched = (id) => void startRun(id)

/** The incubator; hatching a ready egg plays its scene and comes back here, and a Quick Incubator put on an egg redraws it. */
const showIncubator = (back: () => void, play: PlayHatched = playSolo) => {
  endRun()
  setScreen(
    incubator(ui, input, {
      onHatch: (i) => hatchAt(i, () => showIncubator(back, play), play),
      onQuick: (i) => {
        const next = useQuick(loadSave(), i)
        if (next) (writeSave(next), void syncSave(), playSfx('buy'))
        showIncubator(back, play)
      },
      onClose: back,
    }),
  )
}

/**
 * Hatches the ready egg at `index`, saving it with its missions and medals,
 * and plays its scene, then `then`. What it completed toasts once the scene is over.
 */
const hatchAt = (index: number, then: () => void, play: PlayHatched = playSolo) => {
  // The day keeps a family that isn't out yet in its egg (`familyOut`).
  const result = hatchEgg(loadSave(), index, createRng(Date.now()), brasiliaDay(today()))
  if (!result) return then()
  const record = saveHatch(result.save, result.hatch.shiny)
  void syncSave()
  showHatch(result.hatch, then, undefined, () => later(() => progressToast(ui, record)), play)
}

const showHatch = (hatch: Hatch, then: () => void, holdAt?: number, after = () => {}, play: PlayHatched = playSolo) =>
  setScreen(hatchScene(ui, input, hatch, { play: () => (play(hatch.id), after()), done: () => (then(), after()) }, holdAt))

/** Leaves the run; every egg it made ready hatches first ("Oh? The Egg is hatching!"), then `then`. */
const afterRun = (then: () => void) => {
  endRun()
  const ready = loadSave().eggs.findIndex(isReady)
  if (ready < 0) return then()
  hatchAt(ready, () => afterRun(then))
}

/**
 * The lobby's gift box: opens the waiting Mystery Gifts one by one. A shiny
 * hatch plays its scene (recorded in the missions and medals), Cosmog's
 * legend its evolution (`cosmogEvolveScene`) and a shiny
 * ticket goes to the Hall's picker, each coming back to the next gift, or
 * to the lobby once none waits.
 */
const showGifts = () => {
  const back = () => (giftInbox().length > 0 ? showGifts() : showTitle({ focus: 'gifts' }))
  setScreen(
    giftScreen(ui, input, {
      hatch: (hatch) => {
        const record = saveHatch(loadSave(), hatch.shiny)
        void syncSave()
        showHatch(hatch, back, undefined, () => later(() => progressToast(ui, record)))
      },
      pick: () => setScreen(supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: back }, 'pick')),
      evolve: (legend) => setScreen(cosmogEvolveScene(ui, input, legend, back)),
      legendEgg: (legend) => setScreen(manaphyEggScene(ui, input, legend, { play: () => void startRun(legend), done: back })),
      close: () => showTitle({ focus: 'gifts' }),
    }),
  )
}

/**
 * What the legend paths bring to a run's start (`ReplayStart`): the forms the
 * save opened for this legend (`openForms`), and Regigigas's temple or the Ruínas da Decisão, drawn
 * from the seed for the Regi trio's captor (never in its own run).
 */
const pathStart = (save: Save, starter: PlayableId, seed: number): Pick<ReplayStart, 'forms' | 'temple' | 'ruins'> => {
  const forms = openForms(save.paths, starter)
  const caught = (id: LegendId) => isCaptured(save.legends, id)
  // Once Regigigas is captured, the Ruínas da Decisão may come in its temple's place, a Regi caught still in them until its shiny is owned.
  const ruins = ruinsRun(seed, caught, (id) => legendWantIn(save, id) !== null)
  const temple = ruins.length === 0 && starter !== 'regigigas' && templeRun(seed, giantAwake(caught), caught('regigigas'))
  return { ...(forms.length > 0 ? { forms } : {}), ...(temple ? { temple } : {}), ...(ruins.length > 0 ? { ruins } : {}) }
}

/** Moves the run's steps and new eggs into the incubator, once each (a victory banks, then endless banks again). */
const bankHatchery = (r: Run) => {
  const g = r.game
  const steps = toSteps(localPlayer(g).walked)
  const fresh = g.eggs.found.slice(r.hatchery.eggs).map((e) => ({ tier: e.tier, steps: steps - toSteps(e.at) }))
  if (steps === r.hatchery.steps && fresh.length === 0) return
  const { converted } = bankEggs(steps - r.hatchery.steps, fresh)
  r.hatchery = { steps, eggs: g.eggs.found.length }
  r.convertedEggs.full.push(...converted)
}

/**
 * Moves the run's ₽ not banked yet into the wallet and saves its Pokédex log.
 * Quitting keeps coins but forfeits the survival bonus, unless Mewtwo already
 * fell (victory or endless). Every species seen or defeated counts either way.
 */
/** A roaming lake legend's HP taken this run stays taken (`bankRoamer`), whether it fled, fell or is still about as the run ends. */
const bankRoamerHp = (g: Game) => {
  const roam = g.quests.roam
  if (roam && g.coop === null) updateSave((s) => ({ ...s, roamers: bankRoamer(s.roamers, roam.legend, roam.left) }))
}

const bankRun = (r: Run, withBonus: boolean) => {
  const g = r.game
  const total = withBonus ? runEarnings(g).total : g.coins
  if (total > r.paid) depositPokeDollars(total - r.paid)
  r.paid = Math.max(r.paid, total)
  if (g.candies > r.candies) updateSave((save) => addCandies(save, g.candies - r.candies))
  r.candies = Math.max(r.candies, g.candies)
  bankPresents(g)
  r.nuts = bankNuts(ui, g, r.nuts)
  bankHatchery(r)
  bankRoamerHp(g)
  // Merged into the stored Pokédex, which an account sync may have grown during the run (a family on loan is seen, never caught: `loanedLog`).
  updateSave((save) => ({ ...save, dex: mergeDex(save.dex, recordRun(r.dexBase, loanedLog(r.challenge?.day ?? null, g.dexLog))) }))
}

/**
 * Records the run into missions and achievements. Safe to call again (victory,
 * then endless mode, then the way out): only what changed since counts.
 */
const recordProgress = (r: Run) => {
  const summary = summarizeRun(r.game)
  // Reward eggs share the run's egg cap with the eggs it found.
  const record = recordRunProgress(summary, r.recorded, Math.max(0, EGGS.perRun - r.game.eggs.found.length - r.rewardEggs))
  r.recorded = summary
  r.unlocked.push(...record.unlocked)
  r.reward += record.reward
  r.rewardEggs += record.eggs.length
  r.convertedEggs.full.push(...record.converted.full)
  r.convertedEggs.cap.push(...record.converted.cap)
  r.rewardItems.push(...record.items)
  noteNatalMissions(r.game, record.xmas)
  // Cosmog growing (the legend paths): the run counted or not, the runs left and its Sun and Moon, or what it grew into; the results show it as a chip.
  const cosmogNote = cosmogRunNote(record.cosmog, record.cosmogNews)
  r.cosmogNote ??= cosmogNote
  r.masteryNote = joinNotes(r.masteryNote, record.mastery)
  return { ...record, cosmogNote }
}

/**
 * Reports the run to the ranking (signed in): at a victory or a faint, and on
 * the way out, which only sends again if the run went on into endless mode.
 * Quits in the first minute aren't worth a line on the profile.
 */
const rankRun = (r: Run) => {
  const result = runResult(r.game, __GAME_VERSION__)
  if (!rankable(result)) return
  if (r.ranked) r.rank = r.ranked.submit(result, r.recorder.replay)
  // The first challenge run of the day that counts is this device's attempt; it grows if it goes on into endless mode.
  const c = r.challenge
  if (c && (c.attempt || loadAttempt()?.day !== c.day)) {
    c.attempt = true
    saveAttempt({ day: c.day, time: result.time })
  }
}

/** Runs quit in their first minute since the last report: the next `run_end` carries the count. */
let rerolls = 0

/**
 * Reports how the run ended, once, with the build it ended on and, for a faint, what landed the last hit.
 * `left`: the page is going away mid-run, so it goes out by beacon. A run quit or left in its first
 * minute isn't reported (some players restart hundreds of times a day); a quit counts toward `rerolls`.
 */
const reportRun = (r: Run, faint: Extract<GameEvent, { kind: 'gameover' }> | null = null, left = false) => {
  if (r.reported) return
  r.reported = true
  const g = r.game
  const p = localPlayer(g)
  const outcome = g.endless ? 'endless' : g.phase === 'victory' || g.phase === 'gameover' ? g.phase : left ? 'left' : 'quit'
  if ((outcome === 'quit' || outcome === 'left') && g.time < 60) return void (outcome === 'quit' && rerolls++)
  track('run_end', {
    starter: p.starter,
    difficulty: g.difficulty,
    mode: runMode(p.starter),
    outcome,
    minute: Math.floor(g.time / 60),
    level: p.level,
    kills: g.kills,
    stage: p.stage,
    branch: p.branch,
    ability: p.ability.id,
    mega: p.mega.stone,
    megas: p.mega.count,
    moves: p.moves.map((m) => `${m.id}:${m.level}`),
    items: p.items.map((i) => `${i.id}:${i.level}`),
    bosses: g.tally.bossKills,
    mythical: r.mythical,
    mythicalDry: g.mythicalHunt?.dry ?? null,
    foe: faint?.foe ?? null,
    hit: faint?.hit ?? null,
    coins: r.paid,
    bag: [...r.recorder.replay.start.bag],
    ...challengeKind(r.challenge),
    ...runPerf(),
    ...(g.halloween ? { candies: g.candies } : {}),
    ...(g.christmas ? { presents: g.christmas.presents } : {}),
    rerolls,
    opened: takeOpened(),
    safeMode: detail.safe > 0,
    safeLevel: detail.safe,
  }, { beacon: left })
  rerolls = 0
  // The page dying would have left the run unreported: a long run that got here counts toward safe mode turning off.
  if (outcome !== 'left') noteCleanRun(g.time / 60)
}

/** How the device coped with the run (memory now and at its peak, the frames while playing) and which device it was. */
const runPerf = (): RunPerf => {
  const f = runFrames(frames)
  const m = sampleMemory()
  return {
    liveCanvasMb: m.canvasMb,
    peakLiveCanvasMb: m.peakCanvasMb,
    liveCanvases: m.canvases,
    sheetMb: m.sheetMb,
    peakSheetMb: m.peakSheetMb,
    sheets: m.sheets,
    quality: m.quality,
    deviceMemory: deviceMemory(),
    ...deviceNow(),
    frameAvg: f.avg,
    frameP95: f.p95,
    longFrames: f.long,
  }
}

/** The `challenge` field of a run's report: a Desafio do dia run says whether it started as the official attempt. */
/**
 * Whether the run's Zygarde Core shines (`runPieces`): the shell's say, from
 * the run's seed, never in a Desafio do dia, whose seed is everyone's and
 * replays as practice.
 */
const shinyCoreOf = (r: Pick<Run, 'challenge' | 'recorder'>) => DEV_SHINY_CORE.on || (r.challenge === null && runPieces(r.recorder.replay.start.seed).shiny)

const challengeKind = (c: { official: boolean } | null) => (c ? { challenge: c.official ? ('official' as const) : ('practice' as const) } : {})

/** What an error report says about where the player was: in a run, its replay so far, which plays the run again up to the error (`resimulate`). */
const errorContext = (): ErrorContext => {
  const r = run
  if (!r) return { in_run: false }
  const g = r.game
  return { in_run: true, starter: localPlayer(g).starter, phase: g.phase, minute: Math.floor(g.time / 60), tick: r.recorder.tick, replay: JSON.stringify(r.recorder.replay) }
}

/** Whether this engine's optimized code goes stale between runs (`staleJit.ts`). */
const staleJit = jitGoesStale(navigator.userAgent)
/** Set as any run ends on such an engine: the next trip to the lobby, or the next run, starts on a fresh page (`reloadFresh`). */
let ranOnStaleJit = false
const FRESH_PAGE = 'ps:freshPage'

/** Reloads the page into the lobby, past "press start" (`takeFreshPage` at boot). */
const reloadFresh = () => {
  try {
    sessionStorage.setItem(FRESH_PAGE, '1')
  } catch {}
  location.reload()
}

/** Whether this page is `reloadFresh`'s, once. */
const takeFreshPage = () => {
  try {
    const fresh = sessionStorage.getItem(FRESH_PAGE) !== null
    sessionStorage.removeItem(FRESH_PAGE)
    return fresh
  } catch {
    return false
  }
}

const endRun = () => {
  if (!run) return
  ranOnStaleJit = staleJit
  if (run.coop) return endCoopRun(run, run.coop)
  if (run.tutorial) return endTutorial(run, run.tutorial)
  if (run.training) return endDojo(run, run.training)
  if (run.rush) return endRushRun(run)
  bankRun(run, wonRun(run.game))
  reportRun(run)
  rankRun(run)
  // Only a quit run can complete something here: the results screen already showed the rest.
  // The toast waits for the next screen, so it lands on top of it.
  const record = recordProgress(run)
  const cosmogNote = record.cosmogNote
  const mastery = masteryToastContent(record.mastery)
  later(() => (mastery && toast(ui, mastery, 5000, 'mastery'), progressToast(ui, record), natalMissionToast(ui, record.xmas), cosmogNote && toast(ui, cosmogToastContent(cosmogNote), 5000, 'cosmog')))
  void syncSave()
  run.overlay?.dispose()
  run.closeText?.()
  run.hud.dispose()
  clearToasts(ui)
  takeOffLooks()
  run = null
  syncRunWatch()
}

const loadingScreen = () => h('div', { class: 'screen' }, h('p', { class: 'loading blink' }, t().loading))

/** The next run's seed, the day's outbreak, whether it's haunted (Noite das Bruxas), Natal's Christmas run (its day) and the wild cast (a legend's own, `legend`), drawn ahead so the menus can warm up its first stage. */
type RunPlan = { seed: number; outbreak: EnemyId; halloween: boolean; legend: boolean; christmas: DayKey | null; roster: Roster }

/** A Desafio do dia run, as `startRun` takes it: the challenge, and whether the screen called it official. */
type ChallengeRun = { challenge: Challenge; official: boolean }

/** A run's plan from `seed`, `outbreak`, `halloween`, `legend` and `christmas`: the API's for a ranked run, else the game's own and the device's day. */
const planRun = (seed = Date.now(), outbreak = outbreakToday(), halloween = halloweenToday(), legend = false, christmas = christmasRunToday()): RunPlan => ({
  seed,
  outbreak,
  halloween,
  legend,
  christmas,
  roster: runRoster(seed, outbreak, halloween, legend, christmas),
})

let upcoming = planRun()

/**
 * Asks ahead for the next ranked run's ticket (`day`: a Desafio do dia's), so
 * Play never waits on it. Only between runs: a new token replaces the one a
 * run in progress plays. A regular ticket's seed, outbreak and haunting become
 * the next plan, so the menus warm up the cast it draws.
 */
const prefetchRun = (day: DayKey | null = null) =>
  void prefetchRanked(day).then((ticket) => {
    if (!ticket || ticket.seed === null || day) return
    const outbreak = outbreakToday(ticket.outbreak)
    const halloween = halloweenToday(ticket.halloween)
    const christmas = christmasRunToday(ticket.christmas)
    if (upcoming.seed !== ticket.seed || upcoming.outbreak !== outbreak || upcoming.halloween !== halloween || upcoming.christmas !== christmas) upcoming = planRun(ticket.seed, outbreak, halloween, upcoming.legend, christmas)
  })

/**
 * Species a run may need outside its drawn cast, with when they can first show
 * up: the fleeing Meowth, the escort mission's Togepi and the wandering Castform. A rift's legendary,
 * a place's dwellers and the reaper load when the run gets near them (`runSprites`).
 */
const EXTRAS = [
  { dex: MEOWTH_DEX, at: MAP_EVENTS.meowth.spawn.from },
  { dex: CASTFORM_FIND.dex, at: CASTFORM_FIND.from },
  { dex: TOGEPI_DEX, at: FIELD.first },
]

/** Dex numbers of a cast's first stage, the only enemies a run waits for. */
const openingDex = (plan: RunPlan) => rosterSchedule(plan.roster).flatMap((s) => (s.at === 0 ? [s.dex] : []))

/** Milliseconds between sprite syncs (`syncSprites`). */
const SPRITE_SYNC = 3000
/**
 * Syncs a sheet survives undrawn before it's freed: a run lets go of a past
 * stage's horde within seconds; the menus keep what they loaded for a minute,
 * so a screen's art never vanishes while it's open.
 */
const RUN_IDLE = 2
const MENU_IDLE = 20
/** Syncs code-drawn art (`lazy`) survives unasked for before it's let go (`sweepArt`): two minutes. */
const ART_IDLE = 40

/**
 * What the lobby draws from the save, in the colors it shows them: the partner (its first stage),
 * the supporter's companion and the Surto do dia's pair. The lobby draws them from whatever is
 * loaded, so a sweep that freed one (the tab in the background for a minute, no frame drawing
 * them) left the meadow without its partner until the lobby was built again.
 */
const lobbySprites = (): Variant[] => {
  const save = loadSave()
  const c = save.companion
  const outbreak = ENEMIES[outbreakToday()].dex
  return [
    { dex: PLAYABLE[save.partner].line[0].dex, shiny: playsShiny(save, save.partner) },
    ...(c && canWalkWith(save, c, knownTier(save)) ? [{ dex: companionForm(c.id).dex, shiny: c.shiny }] : []),
    { dex: outbreak, shiny: false },
    { dex: outbreak, shiny: true },
  ]
}

/**
 * What the menus stream and keep: the lobby's own (`lobbySprites`) and the Noite das Bruxas' ghosts
 * in the meadow first, the plaza's Kecleon (off screen most of the time, and back after a run swept it),
 * every region's starter trio (the partner select), then the next run's first stage.
 */
const menuSprites = (): Variant[] => [
  ...lobbySprites(),
  ...[
    ...new Set([
    ...(halloweenToday() ? HAUNT_DEX : []),
    KECLEON_DEX,
    // Leavanny at the Boutique, on the plaza's north-west.
    TAILOR.dex,
    // The Dojo's Machoke and Wobbuffet, west of home, and the Estádio's Ninjask, south of it.
    ...DOJO_DEX,
    ...STADIUM_DEX,
    // Smeargle at the Laboratório, north-west of home.
    ...LAB_DEX,
    // Natal's winter: Delibird at the sleigh stop, north of home, and the Stantler that pull its sleigh.
    ...(scene.sleighOut ? WINTER_DEX : []),
    // The plaza's visitors today: Meowth at his caravan, a seasonal stall's keeper.
    ...(scene.plaza.visitors.caravan ? [CARAVAN.dex] : []),
    ...(scene.plaza.visitors.stall ? [STALLS[scene.plaza.visitors.stall].dex] : []),
    // The festival's: Lanturn at its market, Volbeat and Illumise at the tree.
    ...festivalSprites(scene.plaza.festival),
    ...REGIONS.flatMap((r) => r.starters.map((id) => STARTERS[id].line[0].dex)),
      ...openingDex(upcoming),
    ]),
  ].map((dex) => ({ dex, shiny: false })),
]

/**
 * Hands the sprite stream what's needed now and next, and frees the sheets
 * nothing needs any more (`sweepSprites`): during a run its current and next
 * stages, what's alive and the player's line, so a phone's memory stays flat
 * over the 15 minutes instead of holding every species and shiny the run met.
 */
const syncSprites = () => {
  // A run loading its sheets (`loadRunSheets`) has let go of the lobby's: nothing streams them back meanwhile.
  if (startingRun) return
  sweepArt(ART_IDLE)
  if (run) {
    // At safe mode level 2 the cast streams only a little ahead: fewer sheets held at once.
    const { stream, extras, keep } = runSprites(run.game, run.sprites.needs, run.sprites.always, detail.safe === 2)
    // The forms and shiny colors about to show up first, then the cast by when it comes.
    streamSprites([...extras, ...stream])
    // The results screen is a menu: its share card loads the run's shinies and legendaries to draw them.
    const over = run.game.phase === 'gameover' || run.game.phase === 'victory'
    sweepSprites(keep, over ? MENU_IDLE : RUN_IDLE)
    return
  }
  const menu = menuSprites()
  streamSprites(menu)
  sweepSprites({ species: new Set(menu.map((v) => v.dex)), variants: new Set(menu.flatMap((v) => (v.shiny ? [v.dex] : []))) }, MENU_IDLE)
}

/** True while a run swaps the lobby's sheets for its own (`loadRunSheets`): the meadow holds still and the menus' stream waits. */
let startingRun = false

/** Set as a run is set up, until the frame loop draws it: the crash watch then marks the launch done (`launchStep`). */
let firstFrameDue = false

/** The run is set up: the watch says so now, and again once its first frame is drawn (`firstFrameDrawn`). */
const awaitFirstFrame = () => {
  firstFrameDue = true
  launchStep('firstFrame')
}

/** Called after each frame that drew a run: the first one ends its launch. */
const firstFrameDrawn = () => {
  if (!firstFrameDue) return
  firstFrameDue = false
  launchStep('running')
  // The training run isn't the first run: the flow marks its own steps.
  if (!run?.tutorial) firstStep('firstFrame')
}

/** The `ReplayStart` field a run with `starter` takes from the save's Shadows: nothing for the plain one, so its replay stays as it was. */
const shadowStart = (shadows: ShadowSave, starter: PlayableId) => {
  const variant = runVariant(shadows, starter)
  return variant ? { variant } : {}
}

/** A player's whole family (branches included: the evolution scene can land on any of them) in the colors they play, not the normal ones as well. */
const familySheets = (starter: PlayableId, shiny: boolean): Variant[] => familyDex(starter).map((dex) => ({ dex, shiny }))

/**
 * Swaps the lobby's sheets for a run's behind its loading screen: lets go of
 * everything but what the run opens with (the meadow's wanderers, the partner
 * grid, the plaza's keepers), then loads the players' families and the first
 * stage's species ahead of anything else, so a phone never holds both sets.
 * Back in the lobby, the menus' stream (`syncSprites`) brings its own back.
 */
const loadRunSheets = async (families: readonly Variant[], opening: readonly Dex[], progress?: (done: number, total: number) => void) => {
  startingRun = true
  launchStep('sheets')
  // The lobby's own art (the plaza, the Estádio, the Dojo, the logo) goes too: back there, it's drawn again.
  dropLobbyArt()
  // And the code-drawn art the menus asked for (move icons, the partner grid's): the run draws its own,
  // instead of holding the menus' for the first two minutes (`ART_IDLE`) on top of it.
  sweepArt(0)
  try {
    const sheets = [...families, ...opening.map((dex) => ({ dex, shiny: false }))]
    await releaseSprites({ species: new Set(sheets.map((v) => v.dex)), variants: new Set(families.flatMap((v) => (v.shiny ? [v.dex] : []))) })
    await loadAll(sheets, progress)
  } finally {
    startingRun = false
  }
}

/** Set while `startRun` loads a run. */
let launching = false

/**
 * Loads the starter's evolution line and the first stage's species, then starts
 * a fresh run: a regular one from the save (upgrades, the Bag's armed items),
 * or the Desafio do dia's (`challengeStart`: its seed, nothing from the save
 * but the shiny colors). The rest of the cast (later stages, swarms, bosses), the
 * `EXTRAS` and the forms (a Mega, a stance) stream in the background as the run nears them (`syncSprites`).
 * Once per Play: a second call while one loads is dropped, or both runs would load and the
 * first would stay behind the second, its HUD and pick screen frozen over the game.
 */
const startRun = async (starter: PlayableId, daily: ChallengeRun | null = null) => {
  if (launching) return
  launching = true
  try {
    await launchRun(starter, daily)
  } finally {
    launching = false
    // A launch that didn't end in a run (a newer build reloading, or one that threw) leaves no watch behind.
    if (!run) launchStep(null)
  }
}

const launchRun =async (starter: PlayableId, daily: ChallengeRun | null) => {
  // Play again on a build that fell behind (`watchDeploys`): the newer one first, back in the lobby.
  if (reloadForDeploy) return location.reload()
  setScreen(null)
  endRun()
  // "Play again" right after a run on an engine whose code outlives it (`staleJit.ts`): the lobby on a fresh page, the run banked.
  if (ranOnStaleJit) return reloadFresh()
  wonLastRun = false
  // The crash watch holds the launch from here: a page dying while the run loads says where (`launchStep`).
  launchStep('ticket')
  firstStep('loading')
  const c = daily?.challenge ?? null
  // The Desafio do dia's Pokémon is the day's, not the player's pick.
  if (!c) updateSave((s) => ({ ...s, partner: starter }))
  const loading = loadingScreen()
  ui.append(loading)
  // The ticket asked for ahead (or, still on its way, waited for): its clock restarts now, while the sprites load. Without one the run is unranked.
  const ranked = await startRanked(c?.day ?? null, (skip) => {
    const m = t().ranking
    const play = h('button', { class: 'btn selected loading-skip', type: 'button', onclick: skip }, m.playUnranked)
    loading.append(h('p', { class: 'hint' }, m.connecting), play)
    play.focus()
  })
  // A ranked run plays the seed the API dealt (a challenge's is the day's); the replay starts from it and the cast is drawn from it.
  const seed = c ? c.seed : (ranked?.seed ?? upcoming.seed)
  // And the outbreak and haunting it dealt with the ticket (the API checks them by its own clock); without one, the device's day.
  const outbreak = outbreakToday(ranked?.outbreak ?? null)
  const halloween = halloweenToday(ranked?.halloween ?? null)
  const ultra = ultraToday(ranked?.ultra ?? null)
  // Natal's Christmas run, by the API's clock too.
  const christmas = christmasRunToday(ranked?.christmas ?? null)
  const legend = !c && isLegend(starter)
  // A plan from another day (the menus stayed open past midnight) would play yesterday's outbreak (or haunting, or Christmas run).
  const plan = c
    ? planRun(seed, c.outbreak, c.halloween, false, c.christmas)
    : upcoming.seed === seed && upcoming.outbreak === outbreak && upcoming.halloween === halloween && upcoming.legend === legend && upcoming.christmas === christmas
      ? upcoming
      : planRun(seed, outbreak, halloween, legend, christmas)
  // The next run likely plays the same mode: its plan draws that horde.
  if (!c) upcoming = planRun(undefined, undefined, undefined, legend)
  // Armed bag items are used up as the run starts, as many as the shop's level lets a run take (the challenge leaves them in the Bag).
  // Honey stays in the Bag for a run without an outbreak (a legend's).
  const before = loadSave()
  // So does an Everstone for a Pokémon that never evolves anyway (a legend, a single-stage family).
  const evolves = !legend && PLAYABLE[starter].line.length > 1
  const keep = (id: BagItem) => (id === 'honey' && legend) || (id === 'everstone' && !evolves)
  const { bag, used } = c ? { bag: before.bag, used: [] } : useArmed(before.bag, SHOP_LEVELS[before.shop.level].bagSlots, keep)
  updateSave((s) => ({ ...s, bag }))
  const save = loadSave()
  const start: ReplayStart = c ? challengeStart(c, view, challengeShiny(c)) : {
    seed: plan.seed,
    starter,
    difficulty: save.difficulty,
    ranks: save.ranks,
    // An owned shiny (rolled once, a ticket or a shiny hatch) plays shiny unless switched to Normal.
    shiny: playsShiny(save, starter),
    luckyEgg: save.eggs.length === 0 && HATCHLING_IDS.every((id) => !save.hatched[id]),
    outbreak: plan.outbreak,
    halloween: plan.halloween,
    ...(plan.christmas ? { christmas: plan.christmas } : {}),
    bag: used,
    // The shop's armed TMs, evolution items and this Pokémon's Bottle Caps (the challenge brings none).
    tms: armedTms(save.tms, tmLimit(save.shop.level)),
    evo: [...save.evo],
    caps: capLevel(save.caps, starter),
    mythical: mythicalHunt(save),
    // The raid of the day's den (`raidOfDay`), from the Brasília day like the outbreak.
    raid: brasiliaDay(today()),
    // A Shadow (or Purified) Pokémon plays as one unless switched to Normal (`game/shadow.ts`).
    ...shadowStart(save.shadows, starter),
    // The Game Corner poster's pass brings the Rocket Hideout's hatch onto this run's map (`game/hideoutPass.ts`).
    ...(holdsPass(save.hideout) && !isLegend(starter) ? { hideout: true } : {}),
    ultra,
    // The legend paths: the forms the save opened for this legend, and Regigigas's temple for the Regi trio's captor.
    ...pathStart(save, starter, plan.seed),
    wild: wildOf(save),
    view: { w: view.w, h: view.h },
  }
  // Created like a replay is re-simulated (the roster drawn ahead is the same one).
  if (start.hideout) updateSave((s) => ({ ...s, hideout: usePass(s.hideout) }))
  const game = startGame(start, view)
  if (devMap) setDevMap(game, devMap)
  const me = localPlayer(game)
  // The 1/64 roll unlocks this Pokémon's shiny for good (Normal/Shiny on the select screen).
  // (Never for a family Natal's test drive only lends, `ui/testDrive.ts`: the shiny would say it's had.)
  if (me.luckyShiny && !onLoan(c?.day ?? null)) updateSave((s) => ({ ...s, shinyStarters: unlockShinyStarter(s.shinyStarters, starter) }))
  // A shiny run starts in its own colors (and loads only those).
  await loadRunSheets(familySheets(starter, me.shiny), openingDex(plan), firstSheets)
  // The outbreak's shiny can show up in the first minute (in safe mode it loads when one does).
  if (!detail.safe) void preloadShinies([ENEMIES[plan.outbreak].dex])
  loading.remove()
  run = {
    game,
    hud: runHud(game),
    overlay: null,
    shown: null,
    closeText: null,
    paid: 0,
    candies: 0,
    nuts: 0,
    mythical: null,
    reported: false,
    missionsBefore: missionStatus(save.missions, today()),
    recorded: null,
    unlocked: [],
    reward: 0,
    rewardEggs: 0,
    rewardItems: [],
    hatchery: { steps: 0, eggs: 0 },
    convertedEggs: { full: [], cap: [] },
    dexBase: save.dex,
    recorder: startRecording(start),
    ranked: ranked?.ranked ?? null,
    rank: null,
    bestBefore: save.achievements.lifetime.bestTime,
    challenge: daily ? { day: daily.challenge.day, official: daily.official, attempt: false } : null,
    companion: runCompanion(me),
    // The run's own roster: a legend's (`avoidLegend`) may have swapped a boss.
    sprites: { needs: castNeeds(game.roster, [...EXTRAS, ...natalRunExtras(game)]), always: [...familyDex(starter), playerDex(game), ENEMIES[plan.outbreak].dex] },
    coop: null,
    training: null,
    rush: null,
  }
  if (run.companion) run.sprites.always.push(run.companion.dex)
  wearOwnLook()
  // The menus' sheets age out from here; the run's next stage starts streaming.
  syncSprites()
  // The crash watch holds the run from now on (`bugReport.ts`), and the run's own peaks and frames start here.
  resetMemoryPeaks()
  resetRunFrames(frames)
  awaitFirstFrame()
  announceRun(start, run.challenge)
}

/** A run's news that warns or asks for something (a boss, a rift's omen, a hazard): it shows unless the "Avisos na partida" setting says Nenhum. */
const news = (content: HTMLElement | string, ms?: number, key: string | null = null) => runToast(ui, 'important', content, ms, key)
/** A run's minor news (a drop, a berry, a shiny spotted, a milestone the screen already shows): only at Todos. */
/** A roaming legend's or a duel's moment: its sound and cry, and its line on the news (`questNews`). */
const showQuest = (e: Extract<GameEvent, { kind: 'roam' | 'duel' }>) => {
  const q = questNews(e)
  if (q.sfx) playSfx(q.sfx)
  if (q.cry !== null) playCry(cryUrl(q.cry), 0.8)
  if (!q.line) return undefined
  // A roaming legend's lines wear its portrait, as the other legends' moments do.
  const dex = e.kind === 'roam' ? ENEMIES[e.legend].dex : null
  return news(dex === null ? rich(q.line) : h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(dex), alt: '' }), h('span', {}, rich(q.line))), q.ms)
}

const aside = (content: HTMLElement | string, ms?: number, key: string | null = null, tone: ToastTone | null = null) => runToast(ui, 'minor', content, ms, key, tone)

/** The run's first toasts: safe mode coming on after a crash, the challenge it plays, the day's outbreak, then each bag item it used and each TM it armed. */
const announceRun = (start: ReplayStart, challenge: Run['challenge']) => {
  // The first run on this device: how to move, before anything else.
  if (!challenge && loadSave().achievements.lifetime.runs === 0) news(firstRunTip(input.lastKind(), matchMedia('(pointer: coarse)').matches), 7000, 'firstRun')
  if (takeSafeNotice()) news(h('span', { class: 'item-toast' }, h('span', {}, rich(t().toast.safeMode), h('small', {}, t().toast.safeModeHint))), 5200, 'safeMode')
  if (challenge) {
    const m = t().challenge
    news(h('span', { class: 'item-toast' }, h('img', { src: ribbonIcon('gold'), alt: '' }), h('span', {}, rich(m.started(formatDay(challenge.day))), h('small', {}, challenge.official ? m.startedOfficial : m.startedPractice))), 4200, 'challenge')
  }
  if (start.halloween) {
    const m = t().halloween
    aside(h('span', { class: 'item-toast halloween-toast' }, h('img', { src: jackIcon(), alt: '' }), h('span', {}, rich(m.started), h('small', {}, m.startedHint))), 4600, 'halloween')
  }
  natalRunStarted(start.christmas, aside)
  // A legend's horde has no outbreak (`runRoster`).
  if (start.outbreak && !isLegend(start.starter)) {
    const def = ENEMIES[start.outbreak]
    aside(h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(def.dex), alt: '' }), h('span', {}, rich(t().outbreak.started(def.name)), h('small', {}, t().outbreak.hint))), 4200, 'outbreak')
  }
  for (const id of start.bag) aside(h('span', { class: 'item-toast' }, shopIcon(id), h('b', {}, BAG_ITEMS[id].name), t().bag.active[id]), 3200, id)
  // The armed TM says it's the run's first; of two, the run draws one, and which stays a surprise until it drops.
  const armed = start.tms ?? []
  if (armed.length > 0) aside(h('span', { class: 'item-toast' }, ...armed.map((id) => tmPicture(id)), h('span', {}, rich(t().toast.armedTm(armed.map((id) => MOVES[id].name), ARMED_DRAW.level)))), armed.length > 1 ? 4600 : 3200, 'tm-armed')
}

/* ---------------- The Dojo ---------------- */

/** Who trains at the Dojo: the partner select with a plain Treinar bar; Back goes home. */
const showDojo = (initial: PlayableId = loadSave().partner) => {
  endRun()
  const select = starterSelect(
    ui,
    input,
    {
      pick: (id) => setTimeout(() => void startDojo(id), 250),
      back: () => showTitle({ focus: 'dojo' }),
      settings: () => setScreen(openSettings(ui, input, () => showDojo(select.selected()))),
      incubator: () => showIncubator(() => showDojo(select.selected())),
    },
    initial,
    { dojo: true },
  )
  setScreen(select)
}

/**
 * A Dojo session (`game/training.ts`): a run with the save's upgrades, Bottle
 * Caps and colors but no Bag, TMs or luck of its own, turned into the Dojo, in
 * the family's saved build when it has one, with its panel over it
 * (`ui/training.ts`). Nothing of it is banked, ranked or recorded. With
 * `trial`, it plays that Torre trial instead (`game/towerTrial.ts`): the
 * trial's Pokémon and loadout, its screen in the panel's place, and a win
 * banked into the save (`clearTrial`).
 */
/** A new Dojo build's id: the time and a few random digits, in base 36 (`BUILD_ID` in `game/builds.ts`). */
const newBuildId = () => Date.now().toString(36) + Math.floor(Math.random() * 36 ** 4).toString(36)

const startDojo = async (starter: PlayableId, trial: TrialId | null = null) => {
  if (launching) return
  launching = true
  try {
    setScreen(null)
    endRun()
    const loading = loadingScreen()
    ui.append(loading)
    const save = loadSave()
    const shiny = playsShiny(save, starter)
    const game = createGame(starter, view, Date.now(), save.ranks, undefined, { shiny, evo: [...save.evo], caps: capLevel(save.caps, starter), forms: openForms(save.paths, starter) })
    // The 1/64 roll is a run's luck: nothing unlocks at the Dojo, and it plays in the colors picked.
    const me = localPlayer(game)
    me.shiny = shiny
    me.luckyShiny = false
    // The dummies stand left of the player, near enough to share the field the panel leaves open (the camera centers the player there: the panel's `lens`).
    startTraining(game, TRAINING.target, TRAINING.counts[0], { x: -1, y: 0, reach: Math.min(TRAINING.reach, Math.round(view.w * 0.28)) })
    const build = trial ? undefined : pickedBuild(save.buildSets, starter)
    if (build) applyBuild(game, build)
    if (trial) startTrial(game, trial)
    // Opens quietly: no news of the build's ability being picked.
    game.events.length = 0
    await loadRunSheets(familySheets(starter, shiny), [ENEMIES[TRAINING.target].dex])
    loading.remove()
    const start: ReplayStart = { seed: 0, starter, difficulty: save.difficulty, ranks: save.ranks, shiny, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { ...view } }
    const r: Run = {
      game,
      hud: runHud(game),
      overlay: null,
      shown: null,
      closeText: null,
      paid: 0,
      candies: 0,
      nuts: 0,
      mythical: null,
      reported: true,
      missionsBefore: [],
      recorded: null,
      unlocked: [],
      reward: 0,
      rewardEggs: 0,
      rewardItems: [],
      hatchery: { steps: 0, eggs: 0 },
      convertedEggs: { full: [], cap: [] },
      dexBase: save.dex,
      recorder: startRecording(start),
      ranked: null,
      rank: null,
      bestBefore: 0,
      challenge: null,
      companion: runCompanion(me),
      sprites: { needs: [], always: [...familyDex(starter), ENEMIES[TRAINING.target].dex] },
      coop: null,
      training: null,
      rush: null,
    }
    if (r.companion) r.sprites.always.push(r.companion.dex)
    wearOwnLook()
    const name = PLAYABLE[starter].name
    // The build being worked on: the one the session opened with (the picked one), the last loaded or saved.
    let current = trial ? null : (save.buildSets[starter]?.picked ?? null)
    const builds = () => loadSave().buildSets[starter]
    /** Writes the family's builds, syncs them and redraws the panel. */
    const storeBuilds = (change: (sets: BuildSets) => BuildSets) => {
      updateSave((s) => withBuildSets(s, change(s.buildSets)))
      void syncSave()
      panel.refresh?.()
    }
    const buildName = (id: string) => {
      const list = builds()?.list ?? []
      const i = list.findIndex((b) => b.id === id)
      return list[i]?.name || t().training.buildName(i + 1)
    }
    /** Saves what the player carries now: over the build being worked on, or as a new one (`fresh`, or none to work on). */
    const saveBuildNow = (fresh: boolean) => {
      const sets = loadSave().buildSets
      const over = !fresh && current !== null && sets[starter]?.list.some((b) => b.id === current)
      const id = over ? current! : newBuildId()
      const next = saveBuild(sets, starter, buildOf(localPlayer(game)), id, Date.now())
      if (!next) {
        playSfx('denied')
        aside(rich(t().training.buildsFull(BUILDS.cap)), 2600, 'dojo')
        return
      }
      current = id
      storeBuilds(() => next)
      dojo.saved = true
      playSfx('buy')
      news(rich(t().training.saved(buildName(id), name, next[starter]?.picked === id)), 3600, 'dojo')
    }
    if (!trial) dojoPartner = starter
    const panel: DojoPanel = trial ? trialHud(ui, game, {
      ended: (won) => (won ? bankTrial(trial) : null),
      retry: () => void startDojo(starter, trial),
      back: () => void startDojo(dojoPartner, null).then(() => openTower()),
    }) : trainingPanel(ui, game, {
      tower: () => openTower(),
      // A species' sheets load before its dummies stand (and it stays loaded while the session lasts).
      dummies: (target, count) => {
        const dex = ENEMIES[target].dex
        void loadSpecies(dex)
          .catch(() => {})
          .then(() => {
            if (run !== r) return
            if (!r.sprites.always.includes(dex)) r.sprites.always.push(dex)
            setDummies(game, target, count)
            panel.refresh?.()
          })
      },
      builds: {
        set: () => builds(),
        current: () => current,
        save: () => saveBuildNow(false),
        saveNew: () => saveBuildNow(true),
        load: (id) => {
          const b = builds()?.list.find((x) => x.id === id)
          if (!b) return
          applyBuild(game, b)
          game.events.length = 0
          current = id
          playSfx('move')
          aside(rich(t().training.loadedOne(buildName(id))), 2400, 'dojo')
          panel.refresh?.()
        },
        pick: (id) => {
          storeBuilds((sets) => pickBuild(sets, starter, id))
          playSfx('buy')
          aside(rich(t().training.picked(buildName(id), name)), 3000, 'dojo')
        },
        rename: (id, text) => storeBuilds((sets) => renameBuild(sets, starter, id, text, Date.now())),
        remove: (id) => {
          const gone = buildName(id)
          storeBuilds((sets) => deleteBuild(sets, starter, id))
          if (current === id) current = null
          aside(rich(t().training.cleared(gone)), 2600, 'dojo')
        },
      },
      leave: () => leaveDojo(),
      lens: (x, y) => setLens(game, x / cssScale, y / cssScale),
    })
    const dojo: DojoRun = { panel, startedAt: performance.now(), saved: false }
    r.training = dojo
    run = r
    syncSprites()
    resetMemoryPeaks()
    resetRunFrames(frames)
    awaitFirstFrame()
    if (build && current) aside(rich(t().training.loaded(buildName(current), name)), 3000, 'dojo')
  } finally {
    launching = false
  }
}

/* ---------------- The training run ---------------- */

/**
 * The first visit's training run ("Primeiros passos", `game/tutorial.ts`):
 * the save's partner, with no upgrades, on a run Rotom walks through one
 * lesson at a time (`ui/tutorialCoach.ts`). Like the Dojo nothing of it is
 * banked, ranked, recorded or reported, and it can't be lost. Played to its
 * last line or skipped (the coach's Pular, the pause menu's quit), it ends
 * (`endRun`) and `done` decides what comes next.
 */
const startTutorial = async (done: (end: TutorialEnd) => void) => {
  if (launching) return
  launching = true
  try {
    setScreen(null)
    endRun()
    const loading = loadingScreen()
    ui.append(loading)
    const save = loadSave()
    const starter = save.partner
    const shiny = playsShiny(save, starter)
    const game = createGame(starter, view, Date.now(), NO_RANKS, undefined, { shiny, forms: openForms(save.paths, starter) })
    const me = localPlayer(game)
    me.shiny = shiny
    me.luckyShiny = false
    beginTutorial(game)
    game.events.length = 0
    await loadRunSheets(familySheets(starter, shiny), TUTORIAL_DEXES)
    loading.remove()
    const start: ReplayStart = { seed: 0, starter, difficulty: 'normal', ranks: NO_RANKS, shiny, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { ...view } }
    const r: Run = {
      game,
      hud: runHud(game),
      overlay: null,
      shown: null,
      closeText: null,
      paid: 0,
      candies: 0,
      nuts: 0,
      mythical: null,
      reported: true,
      missionsBefore: [],
      recorded: null,
      unlocked: [],
      reward: 0,
      rewardEggs: 0,
      rewardItems: [],
      hatchery: { steps: 0, eggs: 0 },
      convertedEggs: { full: [], cap: [] },
      dexBase: save.dex,
      recorder: startRecording(start),
      ranked: null,
      rank: null,
      bestBefore: 0,
      challenge: null,
      companion: runCompanion(me),
      sprites: { needs: [], always: [...familyDex(starter), ...TUTORIAL_DEXES] },
      coop: null,
      training: null,
      rush: null,
    }
    if (r.companion) r.sprites.always.push(r.companion.dex)
    wearOwnLook()
    /** Ends the run once, then hands over: the furthest step is where it stands, since lessons only move on. */
    const end = (how: TutorialEnd['how']) => {
      if (run !== r) return
      const step = game.training?.tutorial?.step ?? 'move'
      endRun()
      done({ how, step })
    }
    r.tutorial = { coach: tutorialCoach(ui, input, game, { skip: () => end('skipped'), finish: () => end('finished') }), skip: () => end('skipped') }
    run = r
    syncSprites()
    resetMemoryPeaks()
    resetRunFrames(frames)
    awaitFirstFrame()
  } finally {
    launching = false
  }
}

/** Ends a training run: the coach goes, then the run, without banking, ranking, missions or a report. */
const endTutorial = (r: Run, tutorial: TutorialShell) => {
  tutorial.coach.dispose()
  r.overlay?.dispose()
  r.closeText?.()
  r.hud.dispose()
  clearToasts(ui)
  takeOffLooks()
  run = null
  syncRunWatch()
}

/**
 * Hoopa's Rings (`game/rush.ts`) with `starter` at `difficulty`: a run with no
 * horde whose rings bring back the save's captured legends. Like the Dojo it's
 * never banked, ranked nor reported: only its end touches the save (the best
 * time, `bankRush`, and Hoopa's capture through `legendBeaten`).
 */
const startRushRun = async (starter: PlayableId, difficulty: Difficulty) => {
  if (launching) return
  const save = loadSave()
  const lineup = rushLineup(LEGEND_IDS.filter((id) => isCaptured(save.legends, id)), difficulty, Date.now())
  if (!lineup) return
  launching = true
  try {
    setScreen(null)
    endRun()
    const loading = loadingScreen()
    ui.append(loading)
    const shiny = playsShiny(save, starter)
    const game = createGame(starter, view, Date.now(), save.ranks, undefined, { shiny, difficulty, caps: capLevel(save.caps, starter), forms: openForms(save.paths, starter) })
    const me = localPlayer(game)
    me.shiny = shiny
    me.luckyShiny = false
    startRush(game, difficulty, lineup, pickedBuild(save.buildSets, starter) ?? null)
    const dexes = lineup.map((id) => ENEMIES[id].dex)
    await loadRunSheets(familySheets(starter, shiny), dexes)
    loading.remove()
    const start: ReplayStart = { seed: 0, starter, difficulty, ranks: save.ranks, shiny, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { ...view } }
    const r: Run = {
      game,
      hud: runHud(game),
      overlay: null,
      shown: null,
      closeText: null,
      paid: 0,
      candies: 0,
      nuts: 0,
      mythical: null,
      reported: true,
      missionsBefore: [],
      recorded: null,
      unlocked: [],
      reward: 0,
      rewardEggs: 0,
      rewardItems: [],
      hatchery: { steps: 0, eggs: 0 },
      convertedEggs: { full: [], cap: [] },
      dexBase: save.dex,
      recorder: startRecording(start),
      ranked: null,
      rank: null,
      bestBefore: 0,
      challenge: null,
      companion: runCompanion(me),
      sprites: { needs: [], always: [...familyDex(starter), ...dexes] },
      coop: null,
      training: null,
      rush: { difficulty, starter, banked: null },
    }
    if (r.companion) r.sprites.always.push(r.companion.dex)
    wearOwnLook()
    run = r
    syncSprites()
    resetMemoryPeaks()
    resetRunFrames(frames)
    awaitFirstFrame()
    aside(rich(pickedBuild(save.buildSets, starter) ? t().quests.rush.build(PLAYABLE[starter].name) : t().quests.rush.noBuild), 3200, 'rush')
  } finally {
    launching = false
  }
}

/** A rush's end into the save, once: a cleared one's time (`recordRush`); Hoopa's capture came through `legendBeaten` already. */
const bankRush = (g: Game, rush: RushRun) => {
  if (g.phase !== 'victory') return { record: false, caught: false }
  const before = loadSave()
  const { best, record } = recordRush(before.rush, rush.difficulty, Math.round(g.time))
  updateSave((s) => ({ ...s, rush: best }))
  void syncSave()
  // The first clear, at any level, is the one that caught Hoopa.
  return { record, caught: Object.keys(before.rush).length === 0 }
}

/** Leaves Hoopa's Rings for the Lendários tab. */
const leaveRush = () => {
  const starter = run?.rush?.starter
  endRun()
  showMenu(starter ?? loadSave().partner, 'legends')
}

/** Ends a rush: no banking, ranking or missions; its looks and HUD go. */
const endRushRun = (r: Run) => {
  r.overlay?.dispose()
  r.closeText?.()
  r.hud.dispose()
  clearToasts(ui)
  takeOffLooks()
  run = null
  syncRunWatch()
}

/** Leaves the Dojo for the lobby (the panel's Sair, the pause menu's quit). */
const leaveDojo = () => {
  endRun()
  showTitle({ focus: 'dojo' })
}

/** Ends a Dojo session: one `dojo_end` line, then the run goes without banking, ranking or missions. */
const endDojo = (r: Run, dojo: DojoRun) => {
  const p = localPlayer(r.game)
  track('dojo_end', {
    starter: p.starter,
    seconds: Math.round((performance.now() - dojo.startedAt) / 1000),
    saved: dojo.saved,
    moves: p.moves.map((m) => `${m.id}:${m.level}`),
    items: p.items.map((i) => `${i.id}:${i.level}`),
  })
  dojo.panel.dispose()
  r.overlay?.dispose()
  r.closeText?.()
  r.hud.dispose()
  clearToasts(ui)
  takeOffLooks()
  run = null
  syncRunWatch()
}

/** The run's HUD; `menu`: its pause button opens a menu over a run that goes on (co-op). */
const runHud = (game: Game, onPause: () => void = () => game.phase === 'playing' && (game.phase = 'paused'), menu = false) => {
  const hud = createHud(ui, queueSpecial, queueMega, queueTera, queueLunge, onPause, () => requestAnimationFrame(syncMarkerInsets), input.isHeld, menu)
  requestAnimationFrame(syncMarkerInsets)
  return hud
}

/** Measures the HUD (top bar, status box, special button) in world px, so map event arrows stay clear of it. */
const syncMarkerInsets = () => {
  const box = canvas.getBoundingClientRect()
  // Hidden elements (the touch special button on desktop) measure 0x0: they don't count.
  const rect = (sel: string) => {
    const r = ui.querySelector(sel)?.getBoundingClientRect()
    return r && r.height > 0 ? r : null
  }
  const bottomOf = (sel: string) => rect(sel)?.bottom ?? box.top
  const topOf = (sel: string) => rect(sel)?.top ?? box.bottom
  // Co-op: the team's cards in a row under the top bar (a phone held upright) take the top edge too.
  const team = rect('.team-hud')
  const row = team !== null && getComputedStyle(ui.querySelector('.team-hud')!).flexDirection === 'row'
  const top = Math.max(bottomOf('.hud-row'), team && row && team.width > box.width / 2 ? team.bottom : 0) - box.top
  const bottom = box.bottom - Math.min(topOf('.hud .status'), topOf('.special-button'))
  setMarkerInsets({ top: Math.max(0, top) / cssScale + 10, bottom: Math.max(0, bottom) / cssScale + 10, side: 14 })
  // A raid frames its giant under the boss bar (`frameRaid` in `render/teraFx.ts`); the touch buttons keep to the corners, so the player's feet may come near the bottom.
  const boss = rect('.hud .boss:not(.hidden)')
  setRaidRoom({ top: boss ? Math.max(0, boss.bottom - box.top) / cssScale : 0, bottom: 14 })
  // Hoopa's rings frame their legend under the boss bar or the pill, whichever ends lower (`frameRush` in `render/rush.ts`),
  // and keep the player's feet over what covers the bottom's middle (the status box on a phone held upright; nothing sideways).
  const pill = rect('.hud .rift-pill:not(.hidden)')
  const middle = box.left + box.width / 2
  const cover = [rect('.hud .status'), rect('.special-button')].reduce((top, r) => (r && r.left < middle && r.right > middle ? Math.min(top, r.top) : top), box.bottom)
  setRushRoom({ top: Math.max(0, Math.max(boss?.bottom ?? box.top, pill?.bottom ?? box.top) - box.top) / cssScale, bottom: (box.bottom - cover) / cssScale + 8 })
}

/* ---------------- The Flashes hint (WAV-241, `ui/flashHint.ts`) ---------------- */

/** The hint's tap asked for Settings: the next pause menu opens them at once (`settingsFirst`). */
let flashSettingsAsked = false
const takeFlashSettings = () => {
  const asked = flashSettingsAsked
  flashSettingsAsked = false
  return asked
}

/**
 * A calm moment of a run for the hint: playing, no boss, Alpha, rift, raid, rush or duel on,
 * and never in an Arena match (it waits for a run).
 */
const flashHintCalm = (g: Game, playing: boolean) =>
  playing &&
  !g.versus &&
  g.bossId === null &&
  !g.rift.arena &&
  !g.raid.arena &&
  g.rush === null &&
  g.quests.duel?.stage !== 'dueling' &&
  !g.enemies.some((e) => e.alpha !== null && e.dying < 0)

/** The hint's tap: pauses (solo) or opens co-op's menu, with Settings on the Flashes row over it. */
const openFlashSettings = (r: Run) => {
  if (run !== r) return
  const c = r.coop
  if (c) c.menu = true
  else if (r.game.phase === 'playing') r.game.phase = 'paused'
  else return
  playSfx('select')
  wantFlashRow()
  flashSettingsAsked = true
}

/** The one-time toast: where Clarões Reduzidos is, a tap away (the toast column never covers the Pokémon or the touch buttons). */
const showFlashHint = (r: Run) => {
  const m = t().flashHint
  const touch = matchMedia('(pointer: coarse)').matches
  const el = h('button', { type: 'button', class: 'flash-hint' }, rich(m.line), h('small', {}, touch ? m.tapTouch : m.tapClick))
  // On the press, not the click: the toast column files its lines again every frame, which loses a click between press and release. Kept from the stick.
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault()
    e.stopPropagation()
    // Its work is done: it leaves the column at once (co-op's run, and its news, go on under the menu).
    el.closest<HTMLElement>('.toast')?.style.setProperty('display', 'none')
    openFlashSettings(r)
  })
  toast(ui, el, HINT_MS, 'flashHint')
}

/** Each frame of a run: a strong enough screen flash starts the hint's wait; the first calm moment after it shows the hint once. Never in the first visit's training run. */
const tickFlashHint = (r: Run, g: Game, now: number, playing: boolean) => {
  if (flashHint.seen || r.tutorial) return
  const flashes = settings().flashes
  if (g.flash >= HINT_FLASH) noteFlash(flashHint, flashes, now)
  if (!hintDue(flashHint, flashes, flashHintCalm(g, playing), now)) return
  markHintShown()
  showFlashHint(r)
}

/** Each frame of a run: the first manual move this device's player ever holds says what fires it, once (`ui/manualTip.ts`). The training run's coach says it itself, and a match has its own kit. */
const tickManualTip = (r: Run, g: Game, playing: boolean) => {
  if (!playing || r.tutorial || g.versus) return
  const id = takeManualTip(localPlayer(g))
  if (id) news(manualTip(id, input.lastKind()), TIP_MS, 'manualTip')
}

// The shell's own flashes (an Alpha's or a boss's rage, a legend's entrance) count too.
onScreenFlash(() => {
  if (run && !run.tutorial) noteFlash(flashHint, settings().flashes, performance.now() / 1000)
})

/**
 * Settings from the pause menu. The HUD reads its labels once, so a language switch rebuilds it. In an Arena match
 * "Rever tutorial" opens Como jogar a Arena on the match's format (`replayOf`); a run's pause has none.
 */
const runSettings = (r: Run, back: () => void) => {
  const before = locale()
  const match = (r.coop ? r.coop.view.game : r.game).versus
  const arena = arenaMode
  const guide =
    match && arena && replayOf(match ? 'arena' : 'run') === 'arenaGuide'
      ? {
          guide: (root: HTMLElement, keys: Input, close: () => void) => {
            const screen = arena.arenaGuide(root, keys, { format: match.format, done: () => (screen.dispose(), markArenaGuideSeen(), close()) })
            return screen
          },
        }
      : {}
  return openSettings(ui, input, () => {
    if (locale() !== before) {
      r.hud.dispose()
      r.hud = r.coop ? coopRunHud(r.coop) : runHud(r.game)
    }
    // The joystick mode moves the status box and shows or hides the fixed stick.
    dirty = true
    requestAnimationFrame(syncMarkerInsets)
    back()
  }, guide)
}

/** Rebuilds the modal overlay whenever the simulation phase (or this player's offer set) changes. */
const syncOverlay = (r: Run) => {
  const c = r.coop
  // Co-op shows its copy of the game: this player as "the player" (`coop/view.ts`).
  const g = c ? c.view.game : r.game
  const me = localPlayer(g)
  // This player's own pick screen while the world waits on picks; the world's phase otherwise.
  // Co-op: a pick sent closes its screen while it travels; the co-op menu is the client's own.
  // A match's pick cards are never a screen (its tray shows them): only the menu and the end are.
  const phase: Phase =
    c?.menu && !coopOver(g) && g.phase !== 'victory' ? 'paused'
    : g.versus ? (g.phase === 'gameover' ? 'gameover' : 'playing')
    : c?.team.holding(me) ? 'playing'
    // Co-op: a level-up with only the Oran Berry is taken by the simulation on the next tick (`updatePicks`); opening its screen meanwhile flashed it for a frame on every level-up of a maxed build.
    : c && phaseOf(g, me) === 'levelup' && nothingToChoose(me.offers) ? 'playing'
    : phaseOf(g, me)
  if (r.shown?.phase === phase && (r.shown.offers === me.offers || g.versus)) return
  r.overlay?.dispose()
  r.overlay = null
  r.shown = { phase, offers: me.offers }
  r.hud.setMenuOpen(phase !== 'playing' && phase !== 'evolving')
  // Largar item: solo it lands on the spot (into the replay; the Dojo's never is); co-op sends it as a tick entry.
  const drop = (index: number) =>
    c ? c.team.drop(index) : r.training ? dropItem(g, index) : (recordEvent(r.recorder, ['drop', index]), dropItem(g, index))
  // A pick: solo it plays on the spot (and goes into the replay); co-op sends it with the screen's round (`ui/teamLayer.ts`).
  // A duo card may carry the pair of moves the player chose (`pairDuo`); the first pair is the card's own, sent as a plain pick.
  const take = (offer: Offer, pair = 0) => {
    runMoment('pick')
    const index = me.offers.indexOf(offer)
    if (c) return c.team.pick(me, offer, pair > 0 ? pair : undefined)
    if (pair <= 0) {
      recordEvent(r.recorder, ['offer', index])
      return chooseOffer(g, offer)
    }
    recordEvent(r.recorder, ['offer', index, pair])
    pairDuo(g, index, pair)
    chooseOffer(g, me.offers[index]!)
  }
  // A new item's card on a full build is a swap: which item goes first, then the pick (back reopens the cards).
  const pick = (offer: Offer) => {
    // A duo more than one pair of moves can make asks which pair it spends (back reopens the cards).
    const pairs = offer.kind === 'duo' ? duoPairs(me.moves, offer.to, legendSignature(me.starter)) : []
    if (offer.kind === 'duo' && pairs.length > 1) {
      r.overlay?.dispose()
      r.overlay = duoPair(ui, input, g, offer.to, pairs, (pair) => {
        if (pair !== null) return take(offer, pair)
        r.shown = null
        syncOverlay(r)
      })
      if (c) c.team.decorate(r.overlay, g, me, phase)
      return
    }
    if (!needsSwap(me, offer) || offer.kind !== 'item') return take(offer)
    r.overlay?.dispose()
    r.overlay = itemSwap(ui, input, g, offer.id, (index) => {
      if (index === null) {
        r.shown = null
        return syncOverlay(r)
      }
      drop(index)
      take(offer)
    })
    if (c) c.team.decorate(r.overlay, g, me, phase)
  }
  switch (phase) {
    case 'levelup':
      r.overlay = levelUp(
        ui,
        input,
        g,
        pick,
        c
          ? c.team.levelUp(me)
          : {
              reroll: () => (recordEvent(r.recorder, ['reroll']), rerollOffers(g)),
              skip: () => (recordEvent(r.recorder, ['skip']), skipLevelUp(g)),
              banish: (i) => (recordEvent(r.recorder, ['banish', i]), banishOffer(g, i)),
              erase: (i) => (recordEvent(r.recorder, ['erase', i]), eraseMove(g, i)),
            },
      )
      break
    case 'branch':
      r.overlay = branchPick(ui, input, g, pick)
      break
    case 'ability':
      r.overlay = abilityPick(ui, input, g, pick)
      break
    case 'tm':
      // A TM raising an owned move to a fork shows the fork's two branches, as a level-up would.
      r.overlay = me.offers.some((o) => o.kind === 'branch') ? levelUp(ui, input, g, pick) : tmPick(ui, input, g, pick)
      break
    case 'curse':
      r.overlay = cursePick(ui, input, g, pick)
      break
    case 'pokeball':
      r.overlay = pokeballPick(ui, input, g, pick)
      break
    case 'paused':
      if (c) {
        // The co-op menu: the run goes on behind it; leaving asks first.
        r.overlay = pauseMenu(ui, input, g, {
          resume: () => (c.menu = false),
          quit: () => leaveCoopRun(),
          settings: (back) => runSettings(r, back),
          report: bugReportsEnabled ? (back) => bugReportForm(ui, input, back) : null,
          coop: { sound: () => (toggleMute(), !settings().muted), soundOn: !settings().muted },
          surrender: g.versus ? () => c.driver.send({ kind: 'surrender', vote: true }) : undefined,
          drop: g.versus ? undefined : drop,
          settingsFirst: takeFlashSettings(),
        })
        break
      }
      r.overlay = pauseMenu(ui, input, g, {
        // Only from the pause: a late press must never flip a level-up to playing (unrecorded) or end the run under it.
        // A fresh canvas too: the player's way out of a world that stopped drawing behind the pause (`freshCanvas`).
        resume: () => g.phase === 'paused' && ((g.phase = 'playing'), freshCanvas()),
        quit: () => g.phase === 'paused' && (r.tutorial ? r.tutorial.skip() : r.training ? leaveDojo() : r.rush ? leaveRush() : afterRun(() => showMenu())),
        settings: (back) => runSettings(r, back),
        report: bugReportsEnabled ? (back) => bugReportForm(ui, input, back) : null,
        drop,
        quitSpends: () => r.challenge !== null && quitSpendsAttempt(r.challenge, loadAttempt(), g.time),
        settingsFirst: takeFlashSettings(),
      })
      break
    case 'gameover':
    case 'victory':
      if (r.rush) {
        const rush = r.rush
        rush.banked ??= bankRush(g, rush)
        r.overlay = rushEnd(ui, input, g, { ...rush.banked, again: () => void startRushRun(rush.starter, rush.difficulty), leave: () => leaveRush() })
        break
      }
      if (c?.versus) {
        // The match's last toasts would sit over the results.
        clearToasts(ui)
        // Against bots, "Jogar de novo"; a friends' room's "Revanche" shows who's ready; a public queue's adds "Revanche com o time".
        const room = c.versus.local ? {} : { ready: () => againState(c) }
        r.overlay = c.versus.ui.versusEnd(ui, input, g, me, queueMatchEnd(c, me) ?? { again: () => ((c.again = true), playAgain(c)), lobby: () => backToRoom(), ...room }, { kind: c.versus.kind, rp: c.versus.rp })
        break
      }
      if (c) {
        r.overlay = c.team.end(g, me)
        break
      }
      // For Play again: the run is over (endless mode goes on with the token it reported on).
      prefetchRun(r.challenge ? challengeToday().day : null)
      r.overlay = results(
        ui,
        input,
        g,
        () => afterRun(() => void (r.challenge ? replayChallenge() : startRun(loadSave().partner))),
        () => afterRun(() => showMenu()),
        // Lobby: banked, ranked and hatched by `afterRun` like the others, then home as the select's Back goes.
        () => afterRun(() => showTitle({ focus: 'play' })),
        () => (recordEvent(r.recorder, ['endless']), continueEndless(g)),
        {
          badge: titleBadge(loadSave().title),
          report: missionReport(r.missionsBefore, r.reward, r.rewardEggs, r.rewardItems),
          medals: [...medalChips(r.unlocked), ...natalMissionChips(g)],
          mastery: masteryChips(r.masteryNote),
          cosmog: r.cosmogNote ? cosmogChip(r.cosmogNote) : null,
          eggs: { converted: r.convertedEggs, ready: loadSave().eggs.filter(isReady).length },
          news: dexNews(r.dexBase, g.dexLog),
          ranking: rankingEnabled
            ? { panel: rankPanel(r.rank, r.challenge !== null, runMode(me.starter)), open: (back) => rankingScreen(ui, input, back, { difficulty: g.difficulty, mode: runMode(me.starter), challenge: r.challenge !== null, challengeDay: r.challenge?.day }) }
            : null,
          // The day's free gems, once the report answers: what they buy now, a tap away in the Boutique (banked by `afterRun` first, as the other ways out).
          gems: runGems(r.rank),
          share: {
            open: (back) => sharePreview(ui, input, runShare(g, r.dexBase, r.challenge && r.rank ? r.rank.then((o) => (o.kind === 'ranked' ? o.challenge : null)) : null, { bestBefore: r.bestBefore, rank: r.rank }), back),
            glow: me.shiny || g.dexLog.shinies.size > 0 || wonRun(g) || g.time > r.bestBefore,
          },
          // A first run beats nothing: no record to celebrate until there's one to beat.
          record: r.bestBefore > 0 && g.time > r.bestBefore,
          credits: g.phase === 'victory' && rankingEnabled ? creditsLine() : null,
          save: guestSaveCard(),
          invite: rankingEnabled ? resultsInvite(ui, input, { won: wonRun(g), time: g.time, bestBefore: r.bestBefore }) : null,
          testDrive: testDriveInvite(r.challenge?.day ?? null, testDriveDoors()),
        },
      )
      break
  }
  // Co-op pick screens wear the auto-pick clock (and the level-up who already picked).
  if (c && r.overlay) c.team.decorate(r.overlay, g, me, phase)
}

/**
 * Where the results of Natal's test drive lead who liked the family (`testDriveInvite`): Delibird's Saco, his stall while it
 * sells (the Ovo de Natal) and the Safári's trail where there's a Realm. Each banks the run first, as the other ways out.
 */
const testDriveDoors = (): TestDriveDoors => ({
  sack: () => afterRun(() => setScreen(natalEconomyScreen(ui, input, { gifts: showGifts, ...(stallSelling() === 'christmas' ? { stall: () => showTitle({ shop: 'shop', shelf: 'stall' }) } : {}), close: () => showTitle({ focus: 'natalSack' }) }))),
  ...(stallSelling() === 'christmas' ? { egg: () => afterRun(() => showTitle({ shop: 'shop', shelf: 'stall' })) } : {}),
  ...(realmUrl() || isLocalRealm() ? { safari: () => afterRun(() => enterRealm(null, 'trail')) } : {}),
})

/** Dev: the next results' gem line as if the report brought this many gems (`ps.gems('run', n)`, faking), or null. */
let stagedRunGems: number | null = null

/** The results' gem line (`runGemsLine`) for a signed-in player's ranked run, or null; its button opens the Boutique on the item, banked first (`afterRun`). */
const runGems = (rank: Promise<RankOutcome> | null) => {
  const staged = stagedRunGems
  stagedRunGems = null
  const gems = staged !== null ? Promise.resolve(stageRunGems(staged)) : rank?.then(outcomeGems)
  if (!gems || !gemsSignedIn()) return null
  return runGemsLine(gems, (id) => afterRun(() => showBoutique(isSkinId(id) ? 'skins' : 'shop', undefined, null, id)))
}

/** A guest's first runs (`savePromptDue`, this one banked): the results' card for what an account keeps, or null. */
const guestSaveCard = () => {
  const save = loadSave()
  if (!accountsEnabled || accountState().kind !== 'guest' || !savePromptDue(save.achievements.lifetime.runs)) return null
  return saveCard(formatPokeDollars(save.wallet), dexCounts(save.dex).seen, () => askAccount('save', null))
}

/** Level-ups that took the Oran Berry on their own (`takeBerryLevelUps`): the level reached, how many at once and why (`berryReason`: "all maxed" only when it's true). */
const berryToast = (g: Game, count: number) => {
  const me = localPlayer(g)
  const m = t().levelUp
  const line = { maxed: m.autoBerry, forgotten: m.autoBerryForgotten, nothingNew: m.autoBerryNothingNew }[berryReason(me)]
  aside(h('span', { class: 'item-toast' }, h('img', { src: berryIcon(), alt: '' }), rich(line(me.level, count))), 2200, 'autoBerry')
}

/** An evolution item's toast: its icon, a line and a hint under it. One found is minor; one missing (`evoHeld`) explains a held evolution. */
const evoItemToast = (items: readonly EvoItemId[], line: string, hint: string, key: string, show: typeof news) =>
  show(h('span', { class: 'item-toast evo-item-toast' }, ...items.map((id) => shopIcon(id, EVO_ITEMS[id].name)), h('span', {}, rich(line), h('small', {}, hint))), 4200, key)

/** After a branching evolution: the paths it left closed for lack of an item, with their items' icons (none: no toast). */
const closedPathsToast = (g: Game) => {
  const me = localPlayer(g)
  const branch = me.branch
  if (!branch || !branchesAt(me.starter, me.stage).includes(branch)) return
  const held = runEvoItems(g)
  const missing = branchesAt(me.starter, me.stage).flatMap((b) => {
    const item = branchNeeds(b)
    return b !== branch && item && !held.includes(item) ? [item] : []
  })
  if (missing.length === 0) return
  const items = EVO_ITEM_IDS.filter((id) => missing.includes(id))
  aside(h('span', { class: 'item-toast evo-item-toast' }, ...items.map((id) => shopIcon(id, EVO_ITEMS[id].name)), h('span', {}, t().branch.others)), 4200, 'evoClosed')
}

/** After an evolution: what the new form can learn now (`unlockedAt`), each move with its icon. */
const learnsToast = (g: Game) => {
  const me = localPlayer(g)
  const moves = unlockedAt(me.starter, me.branch, me.stage)
  if (moves.length === 0) return
  const chips = moves.map((id) => h('span', { class: 'learn-move', style: `--type:${TYPE_COLORS[MOVES[id].type]}` }, h('img', { src: moveIcon(id), alt: '' }), MOVES[id].name))
  aside(h('span', { class: 'learn-toast' }, h('span', {}, t().toast.learns(playerForm(g).name)), h('span', { class: 'learn-moves' }, ...chips)), 5000, 'learns')
}

/** The ability's word: the pick, and the moments worth a toast (Sturdy holding, a weather called, a milestone, Moody's draw). */
const abilityFeedback = (g: Game, id: AbilityId, moment: 'picked' | 'proc') => {
  const m = t().ability
  const name = ABILITIES[id].name
  const icon = (text: string) => h('span', { class: 'item-toast ability-toast' }, h('img', { src: abilityIcon(id), alt: '' }), rich(text))
  if (moment === 'picked') {
    playSfx('unlock')
    return aside(icon(m.picked(playerForm(g).name, name)), 3200, 'ability')
  }
  // Beast Boost climbs every 12 KOs: its burst plays on the beast (`render/beastBoost.ts`), so only a blip, and a word at the cap.
  if (id === 'beastBoost') {
    const stacks = abilityStacks(g)
    playSfx('stance', 0)
    return stacks >= BEAST_BOOST.max ? aside(icon(m.stack(name, stacks)), 1800, 'ability') : undefined
  }
  const effects: readonly AbilityEffect[] = ABILITIES[id].effects
  const kind = effects.find((e) => e.kind !== 'immune' && e.kind !== 'stats')?.kind
  if (kind === 'sturdy') {
    playSfx('stance', 0)
    flashScreen(ui)
    return news(icon(m.sturdy(name)), 2600, 'ability')
  }
  if (kind === 'guard') return playSfx('stance', 0)
  if (kind === 'summon') return aside(icon(m.summon(name)), 2200, 'ability')
  if (kind === 'onKill') {
    playSfx('shiny')
    return aside(icon(m.stack(name, abilityStacks(g))), 2200, 'ability')
  }
  if (kind === 'moody') {
    const mood = m.moods[localPlayer(g).ability.mood]
    return mood && aside(icon(m.mood(name, mood)), 1800, 'ability')
  }
  if (kind === 'timer') playSfx('item')
}

/** The move or item a Poké Ball held, by its official name. */
const offerName = (offer: Offer) => (offer.kind === 'move' ? MOVES[offer.id].name : offer.kind === 'item' ? ITEMS[offer.id].name : '')

const offerLabel = (offer: Extract<GameEvent, { kind: 'pokeball' }>['offer']) => {
  const m = t().toast
  if (!offer) return m.pokeballEmpty
  if (offer.kind === 'move') return m.pokeballLevel(MOVES[offer.id].name, offer.level)
  if (offer.kind === 'item') return m.pokeballLevel(ITEMS[offer.id].name, offer.level)
  if (offer.kind === 'evolution') return m.pokeballEvolution(MOVES[offer.to].name)
  return m.pokeballBerry
}

/** An Alpha's moments: a roar and a toast when it comes, cues for its charge and rage, a toast when it falls. */
const alphaEvent = (e: Extract<GameEvent, { kind: 'alpha' }>) => {
  const def = ENEMIES[e.enemy]
  switch (e.moment) {
    case 'spawn':
      playSfx('boss')
      playCry(cryUrl(def.dex), 0.8)
      return news(h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(def.dex), alt: '' }), rich(t().alphas.appeared(def.name))), 3600)
    case 'aim':
      return playSfx('growl', 200)
    case 'charge':
      return playSfx('charge', 150)
    case 'shock':
      return playSfx('quake', 150)
    case 'enrage':
      playSfx('boss')
      playCry(cryUrl(def.dex), 0.8)
      return flashScreen(ui)
    case 'down':
      playSfx('evolve')
      return aside(rich(t().alphas.defeated(def.name)), 3200)
  }
}

/** Sounds of enemy traits: the warning (fuse lit, beam aimed, leap) and the moment it goes off. */
const TRAIT_SFX: Record<TraitId, Record<'warn' | 'fire', Sfx | null>> = {
  healer: { warn: null, fire: 'enemyPulse' },
  shield: { warn: null, fire: 'enemyPulse' },
  summoner: { warn: null, fire: 'enemyPulse' },
  kamikaze: { warn: 'selfDestruct', fire: 'blast' },
  beam: { warn: 'beamCharge', fire: 'beam' },
  leaper: { warn: 'leap', fire: 'quake' },
  spitter: { warn: null, fire: 'spit' },
}

/** The simulation events the crash watch marks as key moments (`runMoment`): a phone killing the tab tends to do it right after one. */
const CRUMB_EVENTS: Partial<Record<GameEvent['kind'], CrumbMoment>> = {
  boss: 'boss',
  bossPhase: 'phase',
  riftOmen: 'omen',
  riftEnter: 'rift',
  riftExit: 'riftExit',
  biome: 'biome',
  place: 'place',
  evolved: 'evolve',
  megaStart: 'mega',
  teraStart: 'mega',
  raidEnter: 'rift',
}

/** A Terastal banner or a raid's title card, its box cut in the type's crystal. */
const showTeraBanner = (content: HTMLElement, ms: number) => {
  banner(ui, content, ms)
  dressBanner(content)
}

/**
 * A fusion goes into the combo album (`game/combos.ts`) the moment it happens, so a run that's never finished
 * keeps it. Not from the Dojo, where a duo is picked off a shelf. The album's count when that duo is new to it, else null.
 */
const bankCombo = (g: Game, to: ComboPair[number], from: ComboPair) => {
  if (g.training) return null
  const before = loadSave().combos
  const combos = addCombo(before, to, from)
  if (combos === before) return null
  updateSave((s) => ({ ...s, combos: addCombo(s.combos, to, from) }))
  const count = comboCount(combos)
  return count.made > comboCount(before).made ? count : null
}

/** The sounds and toasts of a simulation event, read off the game as shown (`shownGame`: this player's cries, form, special and Mega in co-op). */
const handleEvent = (r: Run, e: GameEvent) => {
  const g = shownGame(r)
  const moment = CRUMB_EVENTS[e.kind]
  if (moment) runMoment(moment)
  switch (e.kind) {
    case 'hit': return playSfx(e.effective > 1 ? 'superHit' : 'hit', 45)
    case 'kill': return playSfx('kill', 50)
    case 'pickup': return playSfx('pickup', 35)
    case 'coin': return playSfx('coin', 60)
    case 'heal': return playSfx('heal')
    case 'hurt': return playSfx('hurt', 120)
    // Dark Void put this player to sleep: a lullaby (the Poké Flute's) as they drift off.
    case 'playerSleep': return playSfx('flute', 400)
    case 'shatter': return playSfx('break', 60)
    case 'guard': return playSfx('stance', 0)
    case 'stolen':
      playSfx('buy')
      return aside(h('span', { class: 'item-toast' }, h('img', { src: moveIcon('thief'), alt: '' }), rich(t().toast.stolen)), 2600, 'stolen')
    case 'cast': {
      const sound = castSound(e.move) ?? CAST_SFX[e.move]
      return sound && playSfx(sound[0], sound[1])
    }
    case 'levelup': return playSfx('levelUp')
    case 'thunder': return playSfx('thunder', 150)
    case 'quake': return playSfx('quake', 150)
    case 'moveSound': return playSfx(e.sound, 90)
    case 'special': {
      // A chain dash "releases" on every landing: a cut, not an explosion.
      if (e.phase === 'release') return playSfx(gameSpecial(g).def.kind === 'chain' ? 'slash' : 'specialBlast', 0)
      playSfx('specialCharge', 0)
      playCry(playerCry(g), 0.5)
      return aside(rich(t().toast.used(playerName(g), e.name)), 1600, 'special')
    }
    case 'megaChoice': {
      const [a, b] = megasOf(localPlayer(g).starter).map((id) => MEGAS[id].stone)
      playSfx('unlock')
      return a && b && news(rich(t().mega.choose(a, b)), 4200, 'mega')
    }
    case 'megaStone': {
      const def = heldMega(g)
      if (!def) return
      const final = atMegaBase(localPlayer(g))
      playSfx('unlock')
      return news(
        h('span', { class: 'item-toast mega-toast' }, h('img', { src: megaStoneIcon(def), alt: '' }), h('span', {}, rich(t().mega.stone(def.stone)), h('small', {}, rich(final ? t().mega.stoneReady : t().mega.stoneLocked(megaBaseName(g)))))),
        4200,
        'mega',
      )
    }
    case 'megaStart': {
      const def = heldMega(g)
      playSfx('megaCharge', 0)
      playCry(cryUrl(playerDex(g)), 0.6)
      return def && aside(rich(t().mega.reacting(def.stone)), 1400, 'mega')
    }
    case 'mega': {
      playSfx('megaBurst', 0)
      playCry(playerCry(g), 0.9)
      // A Mega SpriteCollab hasn't drawn keeps the regular look: say so, or it reads as a Mega that didn't happen.
      const stone = localPlayer(g).mega.stone
      if (stone && !megaHasSheets(stone)) news(t().mega.noSpriteActive(e.name), 4200, 'megaLook')
      return banner(ui, rich(t().mega.evolved(playerForm(g).name, e.name)), 2400)
    }
    case 'megaEnd':
      playSfx('stance', 0)
      return aside(t().mega.ended(playerName(g)), 1800, 'mega')
    case 'megaReady':
      playSfx('shiny')
      return news(rich(t().mega.ready), 2400, 'mega')
    case 'stance': {
      playSfx('stance', 0)
      const who = playerForm(g).name
      return aside(rich(t().toast.stance(who, t().hud.stances[e.stance])), 1200, 'special')
    }
    case 'boss': {
      const def: EnemyDef = ENEMIES[e.enemy]
      // A wave legendary's cry and title card come with its entrance (`legendTitle`).
      if (isWaveLegend(e.enemy)) return
      if (def.legendary) {
        playSfx('legendary')
        playCry(cryUrl(def.dex), 0.7)
        flashScreen(ui)
        // A legend meets its dark Clone (`isClone`), never itself.
        return banner(ui, rich(t().toast.legendary(localPlayer(g).legend?.id === e.enemy ? t().legend.clone(def.name) : def.name)))
      }
      playSfx('boss')
      playCry(cryUrl(def.dex), 0.5)
      // Natal 2026's bosses come in the event's colors, with words of their own.
      if (winterBossArrives(e.enemy, news)) return
      // A night boss comes in the event's colors.
      if (isNightBoss(e.enemy)) return news(h('span', { class: 'item-toast halloween-toast' }, h('img', { src: portraitUrl(def.dex), alt: '' }), rich(t().halloween.nightBoss(def.name))), 3200)
      return news(rich(t().toast.boss(def.name)), 3200)
    }
    case 'nightBoss': {
      // Its first defeat ticks the Caça aos Fantasmas off (from the run's results, `recordHunt`): the toast says so now.
      const before = loadSave().halloween
      if (before.hunted.includes(e.enemy)) return
      const ticked = recordHunt(before, g.tally.nightBosses).hunted.length
      return aside(h('span', { class: 'item-toast halloween-toast' }, h('img', { src: treatIcon(), alt: '' }), rich(t().halloween.hunted(ENEMIES[e.enemy].name, HALLOWEEN.hunt.candies, ticked, NIGHT_BOSSES.length))), 3600, 'nightBoss')
    }
    case 'disguise': {
      const def = ENEMIES[e.enemy]
      playSfx('break')
      playCry(cryUrl(def.dex), 0.6)
      return news(rich(t().halloween.disguise(def.name)), 2400)
    }
    case 'bossFled': {
      const def = ENEMIES[e.enemy]
      playCry(cryUrl(def.dex), 0.3)
      return news(h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(def.dex), alt: '' }), rich(t().toast.bossFled(def.name))), 3200)
    }
    case 'enrage': {
      // No toast: the cry, the flash and the boss's red outline carry it.
      playSfx('boss')
      playCry(cryUrl(ENEMIES[e.enemy].dex), 0.8)
      return flashScreen(ui)
    }
    case 'shiny': {
      const def = ENEMIES[e.enemy]
      playSfx('shiny')
      playCry(cryUrl(def.dex), 0.4)
      return aside(rich(t().toast.shiny(def.name)), 3200, null, 'shiny')
    }
    case 'caught': {
      const def = ENEMIES[e.enemy]
      if (dexStatus(r.dexBase, def.dex).shiny) return
      playSfx('shiny')
      return aside(h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(def.dex, true), alt: '' }), rich(t().toast.caught(def.name))), 3600, null, 'shiny')
    }
    case 'shinyPlayer': {
      playSfx('shiny')
      return aside(rich(t().toast.shinyPlayer(PLAYABLE[localPlayer(g).starter].name)), 3600, null, 'shiny')
    }
    case 'branchChoice':
      playCry(playerCry(g), 0.6)
      return
    case 'plusMinus':
      playSfx('unlock')
      return news(rich(t().gaHook.plusMinus.linked), 2800)
    case 'evoItem':
      playSfx('unlock')
      return evoItemToast([e.item], t().branch.found(EVO_ITEMS[e.item].name), t().branch.foundHint, 'evoItem', aside)
    case 'evoHeld':
      playCry(playerCry(g), 0.6)
      return evoItemToast(e.items, t().branch.held(playerForm(g).name, e.items.map((id) => `*${EVO_ITEMS[id].name}*`).join(t().branch.or)), t().branch.heldHint, 'evoHeld', news)
    case 'ability':
      return abilityFeedback(g, e.id, e.moment)
    case 'awaken': {
      playCry(playerCry(g))
      r.closeText?.()
      r.closeText = textBox(ui, t().legend.awakening(playerForm(g).name))
      return
    }
    case 'awakened': {
      playSfx('evolve')
      playCry(cryUrl(playerDex(g), e.form ?? undefined))
      r.closeText?.()
      r.closeText = null
      const name = PLAYABLE[localPlayer(g).starter].name
      // A form still behind the community goal keeps the legend's name (`legendStage`): then it just awakened.
      const form = playerForm(g).name
      return aside(rich(e.changed && form !== name ? t().legend.awakenedForm(name, form) : t().legend.awakened(name)), 3500)
    }
    // Banked toward capturing it right away (`ui/capture.ts`), so the capture scene reads it.
    case 'legendBeaten':
      return bankCapture(e.legend, e.shiny, g.endless !== null)
    case 'roam':
      if (e.moment === 'fled' || e.moment === 'caught') bankRoamerHp(g)
      // A roamer that showed up shiny comes back shiny until it's caught (`shinyRoamers`, WAV-301).
      if (g.coop === null && ((e.moment === 'sighted' && g.quests.roam?.shiny) || e.moment === 'caught'))
        updateSave((s) => ({ ...s, shinyRoamers: bankShinyRoamer(s.shinyRoamers, e.legend, e.moment === 'sighted') }))
      // A lake legend back for its shiny may come shiny (a Force's entrance says so on its title card).
      if (e.moment === 'sighted' && g.quests.roam?.shiny && !isForceLegend(e.legend)) news(rich(t().toast.shiny(ENEMIES[e.legend].name)), 3600, 'roamShiny')
      return showQuest(e)
    case 'duel':
      // A caught Sword back for its shiny may wait shiny.
      if (e.moment === 'waiting' && g.quests.duel?.shiny) news(rich(t().toast.shiny(ENEMIES[e.sword].name)), 3600, 'duelShiny')
      return showQuest(e)
    /* The mythicals (`data/mythicals.ts`): Zeraora's storm gathering or gone, Ogerpon's Embody Aspect. */
    case 'storm':
      if (e.moment === 'gathering') {
        playSfx('legendary')
        flashScreen(ui)
        return news(rich(t().mythicals.storm.gathering), 3600)
      }
      return aside(rich(t().mythicals.storm.fled), 2800)
    case 'embodyAspect':
      return aside(rich(t().mythicals.embody(OGERPON_MASKS[e.mask].name)), 2200, 'tera')
    case 'rush':
      if (e.moment === 'down') return
      playSfx(e.legend === 'hoopa' ? 'legendary' : 'boss')
      playCry(cryUrl(ENEMIES[e.legend].dex), 0.8)
      return news(rich(rushRingLine(e.ring, e.rings, e.legend, e.island)), 2600)
    // The Desafio do dia plays the same for everyone: its finales don't count toward the protection.
    case 'mythicalRoll':
      r.mythical = e.enemy ?? 'none'
      if (!r.challenge) updateSave((s) => ({ ...s, mythicalPity: countFinale(s.mythicalPity) }))
      return
    case 'evolve': {
      playCry(cryUrl(e.from))
      r.closeText?.()
      // Tyrogue reads out the build that decided its branch (`ruledBranch`).
      const me = localPlayer(g)
      const build = me.branch ? fighterNow(me) : null
      r.closeText = textBox(ui, build && me.branch ? t().gaHook.tyrogue.evolving(playerForm(g).name, build.attack, build.defense, BRANCHES[me.branch].name) : t().toast.evolving(playerForm(g).name))
      return
    }
    case 'evolved': {
      playSfx('evolve')
      playCry(cryUrl(e.to))
      r.closeText?.()
      r.closeText = null
      // The Trainer Card wears the branch this family took last.
      const me = localPlayer(g)
      const branch = me.branch
      if (branch) updateSave((s) => ({ ...s, branches: { ...s.branches, [me.starter]: branch } }))
      aside(t().toast.evolved(formAt(me.starter, me.branch, me.stage - 1).name, playerForm(g).name), 3500)
      learnsToast(g)
      return closedPathsToast(g)
    }
    case 'moveEvolved':
      playSfx('evolve')
      playCry(playerCry(g), 0.3)
      return aside(rich(t().toast.moveEvolved(MOVES[e.from].name, MOVES[e.to].name), { class: 'toast-evo' }), 3500)
    case 'duoFused': {
      playSfx('duoFuse')
      playCry(playerCry(g), 0.3)
      const fresh = bankCombo(g, e.to, e.from)
      return aside(
        h(
          'span',
          { class: 'item-toast toast-duo' },
          h('img', { src: moveIcon(e.to), alt: '' }),
          rich(t().duo.fused(MOVES[e.from[0]].name, MOVES[e.from[1]].name, MOVES[e.to].name)),
          fresh && h('span', { class: 'tag tag-duo' }, t().comboAlbum.fresh(fresh.made, fresh.total)),
        ),
        3800,
      )
    }
    case 'curse': {
      // The chest's choice has its own screen; Life Orb and Flame Orb bite quietly (the purple number says it).
      if (e.moment === 'found' || e.moment === 'recoil') return
      const line = e.moment === 'taken' ? t().curse.taken(CURSES[e.id].name) : t().curse.left(CURSES[e.id].name)
      return aside(h('span', { class: 'item-toast toast-curse' }, h('img', { src: curseIcon(e.id), alt: '' }), rich(line)), 3000)
    }
    case 'pokeball':
      // A new move or item opens its own screen; taking it already sounded there.
      if (e.moment === 'found') return playSfx('pokeballOpen')
      if (e.moment === 'left') return e.offer && aside(rich(t().pokeballPick.left(offerName(e.offer))), 2200)
      if (e.moment === 'auto') {
        playSfx('pokeballOpen')
        playSfx('levelUp')
      }
      return aside(t().toast.pokeball(offerLabel(e.offer)))
    case 'shinyOffer':
      // The fresh cards on screen say the rest.
      return playSfx('shiny')
    case 'tm':
      return
    case 'tmLearned': {
      const m = t().tm
      const name = MOVES[e.move].name
      playSfx('levelUp')
      playCry(playerCry(g), 0.35)
      const text = e.forgot ? m.learnedInstead(MOVES[e.forgot].name, name) : !e.fresh ? m.raised(name, e.level) : m.learned(name)
      // A move found outside the learnset pays Improviso: the bonus it brought the build to.
      const me = localPlayer(g)
      const improv = e.fresh && isImprovised(me, e.move) ? h('small', {}, t().runChoices.improv.now(improvText(improvCount(me)))) : null
      return aside(h('span', { class: 'item-toast' }, h('img', { src: moveIcon(e.move), alt: '' }), h('span', {}, rich(text), improv)), 3200, 'tm')
    }
    case 'tmMastered':
      playSfx('coin')
      return aside(h('span', { class: 'item-toast' }, h('img', { src: moveIcon(e.move), alt: '' }), rich(t().tm[e.why === 'legendary' ? 'legendarySpent' : 'mastered'](MOVES[e.move].name, formatPokeDollars(e.coins)))), 3000)
    case 'banish':
      // The level-up screen plays the toss itself.
      return
    case 'moveErased':
      playSfx('escaped')
      return aside(h('span', { class: 'item-toast' }, h('img', { src: moveIcon(e.move), alt: '' }), rich(t().moveDeleter.erased(MOVES[e.move].name))), 2400, 'moveErased')
    case 'itemDropped':
      return aside(h('span', { class: 'item-toast' }, h('img', { src: itemIcon(e.id), alt: '' }), rich(t().itemDrop.dropped(ITEMS[e.id].name))), 2200, 'itemDropped')
    case 'consumable': {
      const def = CONSUMABLES[e.item]
      playSfx(def.sfx)
      // An Exp. Share on a maxed build: the X Attack's boost it gave too.
      const line = e.maxed ? rich(t().levelUp.maxedShare(Math.round(BUFFS.xAttack.stats.might * 100), BUFFS.xAttack.duration)) : t().consumables[e.item]
      return aside(h('span', { class: 'item-toast' }, h('img', { src: consumableIcon(e.item), alt: '' }), h('b', {}, def.name), line), e.maxed ? 3000 : 2200, e.item)
    }
    case 'maxedBuild': {
      const me = localPlayer(g)
      for (const id of e.items) {
        const level = me.items.find((i) => i.id === id)?.level ?? 0
        aside(h('span', { class: 'item-toast' }, h('img', { src: itemIcon(id), alt: '' }), rich(t().levelUp.maxedItem(ITEMS[id].name, Math.round(maxedMight(id, level) * 100)))), 3600, `maxed-${id}`)
      }
      return
    }
    case 'reaction':
      playSfx('item')
      return aside(h('span', { class: 'item-toast' }, h('img', { src: itemIcon(e.item), alt: '' }), rich(t().reactions.lit(ITEMS[e.item].name, t().reactions.effects[e.item]))), 4200, `reaction-${e.item}`)
    case 'bellToll':
      return playSfx('shellBell', 1000)
    case 'propBreak':
      return playSfx('break', 60)
    case 'treat':
      return playSfx('treat', 50)
    case 'present':
    case 'snowman':
    case 'presentFlurry':
    case 'natalMap':
      return void natalRunEvent(e, news, aside)
    case 'winterBoss':
    case 'kindGift':
      return void winterBossEvent(e, g, news, aside)
    case 'trickOrTreat': {
      const m = t().halloween
      if (!e.ghost) {
        playSfx('heal')
        return aside(h('span', { class: 'item-toast halloween-toast' }, h('img', { src: treatIcon(), alt: '' }), rich(m.treat)), 2200, 'trickOrTreat')
      }
      playSfx('trick')
      playCry(cryUrl(ENEMIES[e.ghost].dex), 0.5)
      return news(h('span', { class: 'item-toast halloween-toast' }, h('img', { src: portraitUrl(ENEMIES[e.ghost].dex), alt: '' }), rich(m.trick(ENEMIES[e.ghost].name))), 2600, 'trickOrTreat')
    }
    case 'mapEvent':
      // A Christmas run words two of the field missions its own way (chimneys, the stuck sled).
      if (r.game.christmas && natalMissionFeedback(e.notice, news, aside)) return
      return mapEventFeedback(ui, e.notice)
    case 'place':
      return placeFeedback(ui, e.place, e.notice)
    case 'rocketCleared': {
      // Giovanni beaten: Shadow Mewtwo joins the Legend mode (captured if it wasn't), the clear counts, the first one gives the title.
      updateSave((s) => ({
        ...s,
        hideout: hideoutCleared(s.hideout),
        legends: captureByGift(s.legends, 'mewtwo'),
        shadows: grantShadow(s.shadows, 'mewtwo'),
        titles: s.titles.includes('rocketBuster') ? s.titles : [...s.titles, 'rocketBuster'],
      }))
      playSfx('legendary')
      return aside(h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(150), alt: '' }), rich(`${t().rocket.hideout.reward} ${t().rocket.hideout.capture}`)), 5200, null, 'shiny')
    }
    case 'landmark':
      landmarkFeedback(ui, e.landmark, e.moment)
      // A Christmas run's cottage is the Oficina do Delibird: its own name on the sign, its own words for the crate.
      return natalLandmark(ui, r.game, e.landmark, e.moment, aside)
    case 'seasonFind':
      return seasonFindFeedback(ui, e.find, e.moment, r.game.terrain.seed, e.shiny === true)
    case 'path':
      return pathFeedback(ui, e.notice, shinyCoreOf(r))
    case 'hexNut':
      return nutFeedback(ui, g)
    case 'revive':
      playSfx('evolve')
      return news(h('span', { class: 'item-toast' }, h('img', { src: consumableIcon('revive'), alt: '' }), rich(t().toast.revive)), 3000)
    case 'maxRevive':
      playSfx('evolve')
      return news(h('span', { class: 'item-toast' }, shopIcon('maxRevive'), rich(t().toast.maxRevive)), 3400)
    case 'gameover':
      bankRun(r, true)
      recordProgress(r)
      reportRun(r, e)
      rankRun(r)
      playSfx('gameOver')
      return playCry(playerCry(g))
    case 'victory':
      bankRun(r, true)
      recordProgress(r)
      rankRun(r)
      wonLastRun = true
      return playSfx('evolve')
    case 'biome': {
      // Its name, and the types that live there (the horde leans to them).
      const m = t()
      playSfx('item')
      return banner(
        ui,
        h('span', { class: 'biome-banner' }, h('small', {}, BIOMES[e.biome].affinity.map((type) => m.types[type]).join(' · ')), h('b', {}, m.world.biomes[e.biome])),
        2800,
      )
    }
    case 'weather':
      return weatherToast(e.weather, e.prev)
    case 'trait': {
      const sfx = TRAIT_SFX[e.trait][e.phase]
      if (sfx) playSfx(sfx, 120)
      return
    }
    case 'traitIntro': {
      const def = ENEMIES[e.enemy]
      playCry(cryUrl(def.dex), 0.35)
      return news(h('span', { class: 'item-toast' }, h('img', { src: portraitUrl(def.dex), alt: '' }), rich(t().traits[e.trait](def.name))), 3400)
    }
    case 'hazardIntro':
      return news(rich(t().hazards.intro), 3400)
    case 'riftOpen':
      playSfx('shiny')
      return news(rich(g.rift.portal && isUltraBeast(g.rift.portal.legend) ? t().ultra.open : t().rifts.open), 3200)
    case 'riftClosed':
      return aside(t().rifts.closed, 2000)
    case 'riftOmen': {
      const lines = domainLines(e.enemy)
      playSfx('thunder')
      // Rayquaza's Air Lock ends what Kyogre or Groudon stirred up earlier in the run.
      const calmed = e.enemy === 'rayquaza' ? g.rift.met.find((l) => l === 'kyogre' || l === 'groudon') : undefined
      const nod = calmed ? ` ${t().rifts.calms(ENEMIES[calmed].name)}` : ''
      // An Ultra Wormhole's omen says what's coming through, in co-op (no domain lines' sky) too. Either waits for the map's sign to go.
      if (isUltraBeast(e.enemy)) {
        const line = `${lines ? `${lines.omen} ` : ''}${t().ultra.omen(ENEMIES[e.enemy].name)}`
        return afterMapSign(ui, () => news(rich(line), 4600))
      }
      const line = lines ? `${lines.omen}${nod} ${t().rifts.omen(ENEMIES[e.enemy].name)}` : t().rifts.omenFaint
      return afterMapSign(ui, () => news(rich(line), 4200))
    }
    case 'riftEnter': {
      const def = ENEMIES[e.enemy]
      playSfx('legendary')
      flashScreen(ui)
      const lines = domainLines(e.enemy)
      // A domain's legendary shows itself later, in its own forms: they load phase by phase (`bossForms`).
      if (lines) {
        aside(rich(lines.crossing), 3600)
        return banner(ui, rich(t().rifts.enterDomain(lines.place)))
      }
      playCry(cryUrl(def.dex), 0.7)
      return banner(ui, rich(e.shiny ? t().rifts.enterShiny(def.name) : t().rifts.enter(def.name)))
    }
    case 'riftTitle':
      playSfx('legendary')
      playCry(cryUrl(ENEMIES[e.enemy].dex), 0.9)
      // Palkia knows its twin: a player who captured Dialga hears it once the title card is down.
      if (e.enemy === 'palkia' && isCaptured(loadSave().legends, 'dialga')) {
        const line = domainLines('palkia')?.cues?.dialga
        if (line) window.setTimeout(() => news(rich(line), 3600), 2600)
      }
      return flashScreen(ui)
    case 'bossPhase': {
      const def = ENEMIES[e.enemy]
      playSfx('quake')
      playCry(cryUrl(def.dex), 0.7)
      // Dialga's last phase turns Primal on Nightmare (`nightmareForm`): its own line.
      const primal = e.enemy === 'dialga' && g.difficulty === 'nightmare' && phaseForm(phasesOf('dialga')?.[e.phase], 'nightmare') === 'primal'
      const line = primal ? t().mythicals.primal : isRiftLegend(e.enemy) ? domainLines(e.enemy)?.phases[e.phase - 1] : isWaveLegend(e.enemy) ? t().legends.phases[e.enemy][e.phase - 1] : undefined
      return line ? news(rich(line), 3600) : undefined
    }
    case 'bossUltimate':
      playSfx('legendary')
      return news(h('span', { class: 'toast-ultimate' }, `${e.move}!`), 2400, 'ultimate')
    case 'riftCapture': {
      // A pair's capture throws a ball at each: the toast follows the one this event is for.
      const both = g.rift.arena?.domain?.capture
      const capture = both?.kind === e.enemy ? both : both?.partner?.kind === e.enemy ? both.partner : null
      const name = ENEMIES[e.enemy].name
      if (showCapture(ui, e.enemy)) return
      if (capture && captureOutcome(capture) === 'caught') {
        playSfx('unlock')
        return aside(rich(t().rifts.caught(name), { class: 'toast-evo' }), 3600)
      }
      playSfx('break')
      playCry(cryUrl(ENEMIES[e.enemy].dex), 0.6)
      return aside(rich(t().rifts.escaped(name)), 3200)
    }
    case 'domainCue': {
      // Palkia's portals: a whoosh as a player goes through one.
      if (e.cue === 'warp' || e.cue === 'thrownBack' || e.cue === 'swap') playSfx('whoosh')
      const line = domainLines(e.enemy)?.cues?.[e.cue]
      return line ? news(rich(line), 1600) : undefined
    }
    case 'pairDown':
      playSfx('quake')
      playCry(cryUrl(ENEMIES[e.partner].dex), 0.9)
      return news(rich(t().rifts.pairDown(ENEMIES[e.enemy].name, ENEMIES[e.partner].name)), 3600)
    case 'pairRevive':
      playSfx('evolve')
      playCry(cryUrl(ENEMIES[e.partner].dex), 0.8)
      return news(rich(t().rifts.pairRevive(ENEMIES[e.enemy].name, ENEMIES[e.partner].name)), 3200)
    case 'bossGuard':
      playSfx(e.up ? 'legendary' : 'break')
      return news(rich(e.up ? t().rifts.guardUp(ENEMIES[e.enemy].name) : t().rifts.guardDown), e.up ? 3400 : 2200)
    case 'legendTitle':
      playSfx(e.shiny ? 'shiny' : 'legendary')
      playCry(cryUrl(ENEMIES[e.enemy].dex), 0.9)
      if (e.shiny) aside(rich(t().toast.shiny(ENEMIES[e.enemy].name)), 3200, null, 'shiny')
      return flashScreen(ui)
    case 'bossCapture': {
      const capture = g.legendScene?.capture
      const name = ENEMIES[e.enemy].name
      if (showCapture(ui, e.enemy)) return
      if (capture && captureOutcome(capture) === 'caught') {
        playSfx('unlock')
        return aside(rich(t().rifts.caught(name), { class: 'toast-evo' }), 3200)
      }
      playSfx('break')
      playCry(cryUrl(ENEMIES[e.enemy].dex), 0.6)
      return aside(rich(t().rifts.escaped(name)), 2800)
    }
    case 'riftCleared': {
      playSfx('evolve')
      const partner = partnerOf(e.enemy)
      const text = partner ? t().rifts.pairCleared(ENEMIES[e.enemy].name, ENEMIES[partner].name) : t().rifts.cleared(ENEMIES[e.enemy].name)
      return aside(rich(text, { class: 'toast-evo' }), 3500)
    }
    /* Terastal (`game/tera.ts`) and the Tera Raids (`game/teraRaid.ts`). */
    case 'teraShards':
      playSfx('unlock')
      return news(rich(t().tera.shardsChoice), 4200, 'tera')
    case 'teraShard':
      playSfx('unlock')
      // Ogerpon's shard is a mask (`game/ogerpon.ts`).
      if (playsOgerpon(localPlayer(g))) return news(rich(t().mythicals.mask(OGERPON_MASKS[maskOf(e.tera)].name)), 3200, 'tera')
      return news(shardToast(e.tera, e.from), 3600, 'tera')
    case 'teraReady':
      playSfx('shiny')
      return news(rich(t().tera.readyNews), 2400, 'tera')
    case 'teraStart':
      playSfx('megaCharge', 0)
      playCry(cryUrl(playerDex(g)), 0.6)
      return aside(t().tera.start(playerName(g)), 1400, 'tera')
    case 'tera':
      playSfx('megaBurst', 0)
      playSfx('break', 0)
      playCry(playerCry(g), 0.9)
      return teraStrip(ui, playerName(g), e.tera)
    case 'teraEnd':
      playSfx('stance', 0)
      return aside(t().tera.ended(playerName(g)), 1800, 'tera')
    case 'stellarStrike':
      return playSfx('superHit', 80)
    case 'stellarPulse':
      playSfx('shiny')
      return aside(t().tera.stellarPulse, 1600, 'tera')
    case 'raidOpen':
      playSfx('shiny')
      // Ogerpon's own den (`ogerponRaid`) says whose it is and in which mask.
      if (e.raid.boss === 'ogerpon') {
        playCry(cryUrl(ENEMIES.ogerpon.dex), 0.6)
        return news(rich(t().mythicals.raid(OGERPON_MASKS[maskOf(e.raid.tera)].name)), 4600, 'raid')
      }
      return news(denToast(e.raid, e.day), 4200, 'raid')
    case 'raidClosed':
      return aside(t().raid.closed, 2000, 'raid')
    case 'raidEnter': {
      playSfx('legendary')
      playCry(cryUrl(ENEMIES[e.raid.boss].dex), 0.7)
      flashScreen(ui)
      // The boss bar shows from this frame on: measure it for the raid's framing once it's laid out.
      setTimeout(syncMarkerInsets, 60)
      return showTeraBanner(raidBanner(e.raid), 2800)
    }
    case 'raidShield':
      if (e.moment === 'up') {
        playSfx('megaCharge', 0)
        return news(rich(t().raid.shieldUp), 3200, 'raidShield')
      }
      playSfx('break', 0)
      playSfx('megaBurst', 0)
      return news(rich(t().raid.shieldBroken), 2400, 'raidShield')
    case 'raidStorm':
      return playSfx('quake', 300)
    case 'raidCleared':
      playSfx('evolve')
      if (e.day) news(rich(t().raid.clearedDay), 3600, 'raidDay')
      return aside(rich(t().raid.cleared(ENEMIES[e.raid.boss].name), { class: 'toast-evo' }), 3500, 'raid')
    case 'raidFall':
      playSfx('riftFall')
      playCry(playerCry(g))
      return news(t().raid.fall, 2800, 'raid')
    case 'raidExit':
      if (e.outcome === 'timeout') {
        playSfx('quake')
        return news(t().raid.timeout, 3000, 'raid')
      }
      if (e.outcome === 'fallen') flashScreen(ui)
      return
    case 'riftFall':
      playSfx('riftFall')
      playCry(playerCry(g))
      return news(rich(t().rifts.fall(ENEMIES[e.enemy].name)), 2800)
    case 'riftExit':
      if (e.outcome === 'collapse') {
        playSfx('quake')
        return news(t().rifts.collapse, 3000)
      }
      if (e.outcome === 'fallen') {
        flashScreen(ui)
        return news(rich(t().rifts.fallen), 3200)
      }
      return
    case 'reaper':
      playSfx('legendary')
      playCry(cryUrl(ENEMIES[REAPER].dex), 0.8)
      flashScreen(ui)
      return banner(ui, rich(e.defeats > 0 ? t().rifts.reaperBack : t().rifts.reaper))
    case 'reaperDown':
      playSfx('evolve')
      flashScreen(ui)
      return banner(ui, rich(t().rifts.reaperDown))
    case 'alpha':
      return alphaEvent(e)
    case 'alphaPrize':
      return aside(rich(t().alphas.prize), 2600)
    case 'egg': {
      const m = t().eggs
      // The run's eggs bank when it ends: this one takes a slot, a place in line or ₽, after the ones found before it.
      const save = loadSave()
      const nth = g.eggs.found.length - r.hatchery.eggs
      const text =
        save.eggQueue.length === 0 && nth <= freeSlots(save.eggs, incubatorSlots(save))
          ? m.found(m.tiers[e.tier])
          : nth <= eggRoom(save)
            ? m.foundQueued(m.tiers[e.tier])
            : m.foundFull(m.tiers[e.tier], formatPokeDollars(EGG_TIERS[e.tier].refund))
      playSfx('unlock')
      return aside(h('span', { class: 'item-toast' }, h('img', { src: eggIcon(e.tier), alt: '' }), rich(text)), 3600)
    }
  }
}

/** Announces a weather change: what started (and what it does), or what just ended. The newest replaces one still showing. */
const weatherToast = (next: WeatherId, prev: WeatherId) => {
  const w = t().world
  if (next === 'clear') {
    if (prev !== 'clear') aside(h('span', { class: 'item-toast' }, h('img', { src: weatherIcon(prev), alt: '' }), w.weatherEnd[prev]), 2600, 'weather')
    return
  }
  playSfx('select')
  aside(
    h('span', { class: 'item-toast weather-toast' }, h('img', { src: weatherIcon(next), alt: '' }), h('span', {}, rich(w.weatherStart[next]), h('small', {}, w.weatherHint[next]))),
    3400,
    'weather',
  )
}

/* ---------------- Music ---------------- */

/**
 * Where the music plays, for the Rádio (`radioTheme`): a menu (the results and the
 * Poké Realm's rooms too), a run, or a fight (a boss, a rift, a legend's domain, a
 * Tera Raid's den, and a Realm mini game, whose theme is part of the game, like the Safári's battles).
 */
const musicPlace = (r: Run | null): MusicPlace => {
  if (!r) return realmGame() ? 'fight' : 'menu'
  if (r.game.phase === 'gameover' || r.game.phase === 'victory') return 'menu'
  return r.game.rift.arena !== null || r.game.raid.arena !== null || r.game.bossId !== null ? 'fight' : 'run'
}

/**
 * Silence until "press start". A secret base's music wins; then the Rádio,
 * where its setting lets it play (`radioOver`); then the game's own (`gameTheme`).
 */
const themeFor = (r: Run | null): ThemeId | null => {
  if (!pressedStart) return null
  // A secret base's jukebox (or piano, or DJ booth) plays its track for everyone there (`ui/realm.ts`).
  const base = r ? null : realmJukebox()
  if (base) return base
  const auto = gameTheme(r)
  return radioOver(auto, musicPlace(r)) ?? auto
}

/** The game's own music: menus play the lobby's pick (`lobbyTheme`; the Poké Realm its own), a run its biome's theme, a raid's den and the Dojo theirs (`raidDojoMusic.ts`), and a living boss takes over until it falls. */
const gameTheme = (r: Run | null): ThemeId => {
  // The Poké Realm plays its own: the mini game open, else the room (`realmMusic.ts`).
  const realm = r ? null : realmTheme()
  if (realm) return realm
  // The lobby's rotation by the hour (the Noite das Bruxas' tower and the Festival da Praça's tune on their days), held until a run starts.
  if (!r || r.game.phase === 'gameover' || r.game.phase === 'victory') return lobbyTheme()
  leaveLobby()
  // A legendary's domain plays its crossing's theme, then its own from the moment it shows itself.
  const domain = r.game.rift.arena?.domain
  if (domain) return domainTheme(domain)
  // A Tera Raid's den plays its own from the way in to the way out, its giant (the run's `bossId`) included.
  if (r.game.raid.arena) return 'teraRaid'
  // The Dojo trains to its own, a Torre trial to the Torre's; the training run plays the route's, and the boss theme for its Alpha.
  if (r.game.training && !r.game.training.tutorial) return r.game.training.trial ? 'kubfuTower' : 'dojo'
  // A rift arena keeps the boss theme until the player is back, loot window included; a place plays its own.
  const inside = r.game.place.inside
  // A wave legendary plays its own theme from its entrance on.
  const boss = r.game.bossId === null ? undefined : r.game.enemies.find((e) => e.id === r.game.bossId)
  if (boss && isWaveLegend(boss.kind)) return LEGEND_THEME[boss.kind]
  if (r.game.bossId !== null || r.game.rift.arena !== null) return 'boss'
  if (inside) return PLACES[inside.id].theme
  // A Natal run's open map plays the event's own, whatever the biome.
  return r.game.christmas !== null ? 'christmasRun' : BIOMES[localPlayer(r.game).biome].theme
}

/* ---------------- Global keys ---------------- */

input.onKey((key) => {
  unlockAudio()
  if (key === 'KeyM') toggleMute()
  if (!run) return
  const g = run.game
  // Co-op never pauses the world: the menu opens over it.
  if ((key === 'Escape' || key === 'KeyP') && run.coop) run.coop.menu = true
  else if ((key === 'Escape' || key === 'KeyP') && g.phase === 'playing') g.phase = 'paused'
  // A match hears its kit on its own keys (`ui/arenaControls.ts`): E is Move 2 there, not Mega.
  if (g.versus) return
  if (key === 'Space') queueSpecial()
  if (key === 'KeyE') queueMega()
  if (key === 'KeyR') queueTera()
  if (key === 'ShiftLeft' || key === 'ShiftRight') queueLunge()
})
// Touch only counts as a user activation on pointerup/touchend (not pointerdown).
for (const type of ['pointerdown', 'pointerup', 'touchend'] as const) window.addEventListener(type, unlockAudio)

/* ---------------- Browser chrome ---------------- */

// No pinch/double-tap zoom, pull-to-refresh, rubber-banding or long-press menus.
// CSS `touch-action` covers most browsers; these guards cover iOS Safari quirks.
// A one-finger drag still scrolls inside a screen or the Kecleon Shop's panel, which lives over the plaza, outside any screen
// (the Festival da Praça's and the Boutique's sheets are too: `.shop-sheet.festival-sheet`, `.shop-sheet.boutique-sheet`).
const blockDefault = (e: Event) => e.preventDefault()
document.addEventListener('contextmenu', blockDefault)
document.addEventListener('gesturestart', blockDefault)
document.addEventListener(
  'touchmove',
  (e) => {
    const inScrollable = e.target instanceof Element && e.target.closest('.screen, .shop-sheet, .dojo-panel')
    if (e.touches.length > 1 || !inScrollable) e.preventDefault()
  },
  { passive: false },
)

document.addEventListener('visibilitychange', () => {
  // Co-op: hidden, the run isn't simulated and nothing is sent (the relay calls the seat away); back, it catches up.
  activeCoopClient()?.setHidden(document.hidden)
  // A phone may never come back to it: the run's link numbers so far go out now (once; the end sends the final ones).
  if (document.hidden && run?.coop) reportNet(run.coop, 'hidden')
  // An Arena match's report as it stands, for the next page load if this one never comes back (`gone`).
  if (document.hidden && run?.coop) holdVersus(run.coop)
  if (document.hidden && !run?.coop && run?.game.phase === 'playing') run.game.phase = 'paused'
  if (document.hidden && !run?.coop) letGoWhileHidden()
  if (!document.hidden) cameBack()
})
// iOS doesn't always say `visibilitychange` on unlocking or coming back from another app: these say it too.
window.addEventListener('pageshow', () => cameBack())
window.addEventListener('focus', () => cameBack())

/**
 * Asks before closing or reloading the tab while a run is on (paused and
 * level-up included; the results screen isn't). Every page navigation the
 * game makes (signing in, the guide, the title's links) starts from a menu,
 * with no run, so none of them is asked. iOS Safari ignores this prompt.
 */
// The page goes away mid-run (closed, reloaded): a co-op run's link numbers (and an Arena match's report), or a solo run's end, go out by beacon; so does a queue's wait.
window.addEventListener('pagehide', () => {
  endQueueAttempt({ result: 'left' }, null, true)
  endCoopSearch({ result: 'left' }, true)
  if (!run) return
  if (!run.coop) return reportRun(run, null, true)
  reportVersus(run.coop, 'left', true)
  reportNet(run.coop, 'unload')
})

window.addEventListener('beforeunload', (e) => {
  if (!run || run.game.phase === 'gameover' || run.game.phase === 'victory') return
  e.preventDefault()
  e.returnValue = true
})

/* ---------------- Co-op ---------------- */

/** The clients whose events the shell acts on, each wired once (`watchCoop`): co-op's and each Arena match's in-page one. */
const watchedClients = new WeakSet<CoopClient>()

/** Banks this player's share of a co-op run (deltas, never twice: `coop/bank.ts`). */
const bankCoop = (r: Run, c: CoopRun, withBonus: boolean) => {
  const g = c.runner.game
  // An Arena match banks nothing from the run: no ₽, eggs, Pokédex or missions.
  if (g.versus) return
  bankCoopRun(g, c.runner.room, c.runner.start.id, c.runner.slot, withBonus, r.dexBase)
  // The eggs found so far are in the incubator now: an egg found after (endless) counts the slots from here, as solo's toast does.
  r.hatchery = { ...r.hatchery, eggs: g.eggs.found.length }
  void syncSave()
}

/** Leaves the co-op run's shell (not the room): banks what's due, reports how it went for this player, drops the HUD. */
const endCoopRun = (r: Run, c: CoopRun) => {
  const g = c.runner.game
  // An Arena match still on: the player went elsewhere (once; a match that ended already reported).
  reportVersus(c, 'quit')
  bankCoop(r, c, wonRun(g) || coopOver(g))
  const outcome = wonRun(g) ? (g.endless ? 'endless' : 'victory') : coopOver(g) ? 'wipe' : 'left'
  // The run's end for this player goes out with its link's numbers (an Arena match's result is `versus_end`).
  reportNet(c, outcome)
  r.overlay?.dispose()
  r.closeText?.()
  r.hud.dispose()
  c.team.dispose()
  c.versus?.hud.dispose()
  c.versus?.tray.dispose()
  c.versus?.talk.dispose()
  c.versus?.controls.dispose()
  takeOffLooks()
  freeWearables()
  clearToasts(ui)
  run = null
  syncRunWatch()
}

/** The co-op end's Ranking: the board of the run's team size and difficulty (its Legend side for a Legend room's run, its seats playing legends), the day's co-op board for a Desafio co-op run. */
const coopEndBoard = (g: Game, back: () => void) =>
  rankingScreen(ui, input, back, { difficulty: g.difficulty, challenge: g.coop?.challenge != null, coop: { size: parseTeamSize(g.players.length) ?? 2, legend: g.players.some((p) => p.legend !== null) } })

/** This player's `coop_net` for the co-op run (`coopShell.ts`): at its end, or when the page hides or unloads mid-run. */
const reportNet = (c: CoopRun, outcome: CoopNetOutcome) => !c.versus?.local && reportCoopNet(c.client, c.runner, c.net, outcome, runPerf())

/** Leaves the room for good (the Pokémon leaves the field), back to the title. */
const leaveCoopRun = () => {
  const c = run?.coop
  // A match against bots: its in-page relay goes with it, back to the Arena's screen.
  if (c?.versus?.local) {
    endRun()
    closeArenaClient()
    return showArena()
  }
  if (run && c) bankCoop(run, c, wonRun(c.runner.game) || coopOver(c.runner.game))
  coopClient()?.leave()
  removeBots()
  linkRoom(null)
  leftRun = null
  queueRoom = null
  showTitle()
}

/**
 * The run that "Voltar ao lobby" left, by room code and run id (run ids
 * count from 1 in every room): its late `run` events (a resume, a heal)
 * don't pull this player back into it.
 */
let leftRun: { code: string; run: number } | null = null

/** "Voltar ao lobby" on the end screen: the run screen goes (banked), the room stays, and its screen comes back. */
const backToRoom = () => {
  const c = run?.coop
  // Against bots there's no room to go back to: the match's relay goes, back to the lobby.
  if (c?.versus?.local) {
    endRun()
    closeArenaClient()
    return showTitle({ focus: 'arena' })
  }
  leftRun = c ? { code: c.runner.room, run: c.runner.start.id } : null
  endRun()
  showRoom()
}

/** The run's HUD in co-op: drawn from the draw copy, and its pause button opens the co-op menu (the run goes on). */
const coopRunHud = (c: CoopRun) => runHud(c.view.game, () => (c.menu = true), true)

/** Where "Jogar de novo" stands, for the end screen: who asked, and how many of the room online are ready (the host counts). */
const againState = (c: CoopRun) => {
  const st = c.client.state()
  const online = st.room?.members.filter((m) => m.online) ?? []
  return { asked: c.again, host: online.some((m) => m.seat === st.seat && m.host), ready: online.filter((m) => m.host || m.ready).length, total: online.length }
}

/**
 * "Jogar de novo" once asked (`c.again`), each time the room changes: a
 * guest gets ready, the host starts the next run once everyone online is
 * (the driver does either). Waits out the run the relay hasn't closed yet,
 * whose end resets everyone's ready.
 */
const playAgain = (c: CoopRun) => {
  const st = c.client.state()
  const room = st.room
  if (!c.again || !room || room.phase === 'playing') return
  const me = room.members.find((m) => m.seat === st.seat)
  if (!me) return
  if (!me.host && me.ready) return
  if (me.host && !room.members.every((m) => m.host || !m.online || m.ready)) return
  c.driver.playAgain()
}

/**
 * Enters a co-op run the client is in (it began, or this tab joined it):
 * loads every player's family and the run's opening, then shows it. The
 * client keeps stepping the run meanwhile (`frame`). `startsIn`: a run that
 * just began, its tick 0 that many ms from now.
 */
const startCoopRun = async (client: CoopClient, runner: Runner, startsIn: number | null = null) => {
  if (run?.coop?.runner === runner) return
  // When tick 0 goes out (performance.now() s), for a match's opening countdown: the splash may take most of the wait.
  const goAt = startsIn === null ? null : performance.now() / 1000 + startsIn / 1000
  setScreen(null)
  endRun()
  const g = runner.game
  // A match's screens are the Arena's chunk: usually here already (the Arena's screen or the room loaded it).
  const arena = g.versus ? await loadArena().catch(() => null) : null
  if (g.versus && !arena) {
    toast(ui, t().loadFailed, 4000, 'lazyFailed')
    return backToRoom()
  }
  if (run?.coop?.runner === runner) return
  // A match opens on its lineups (`ui/versusSplash.ts`), held a moment so they read; a run on the plain loading line.
  // A ranked ticket matched as Casual says so here: its room starts at once, so the queue screen's note barely shows.
  const downgraded = queueMatch?.room === runner.room && queueMatch.asked === 'ranked' && queueMatch.kind === 'casual'
  const splash = arena ? arena.versusSplash(ui, g, runner.slot, downgraded ? t().versus.queue.downgraded : null) : null
  const loading = splash?.el ?? loadingScreen()
  if (!splash) ui.append(loading)
  // A match's wild are its camps and objectives, not a run's waves.
  const opening = g.versus ? VERSUS_CAST : rosterSchedule(g.roster).flatMap((s) => (s.at === 0 ? [s.dex] : []))
  await loadRunSheets(g.players.flatMap((p) => familySheets(p.starter, p.shiny)), opening, splash?.progress)
  await splash?.hold()
  if (splash) splash.dispose()
  else loading.remove()
  // Closed for good while loading (kicked, the room gone): the close already went back to the title.
  if (client.state().status.kind === 'closed') return launchStep(null)
  // The run may have moved on while loading (a heal, a newer run): show the client's current one.
  const live = client.state().runner
  if (!live) return launchStep(null)
  if (run?.coop?.runner === live) return awaitFirstFrame()
  if (run) endRun()
  const save = loadSave()
  // Natal 2026: an Arena match is drawn under today's snow (this screen's own look, `ui/natalArena.ts`).
  if (live.game.versus) dressArena()
  const view = createDrawView(live.game)
  const driver = coopDriver(client, () => backToRoom())
  // A match's social layer maps the field through the drawn camera (`view.camera`, refreshed in place every frame).
  const talk = arena
    ? arena.createVersusTalk(ui, input, {
        send: (e) => driver.send(e),
        toScreen: (x, y) => ({ x: (x - Math.round(view.camera.x)) * cssScale, y: (y - Math.round(view.camera.y)) * cssScale }),
        toWorld: (x, y) => ({ x: Math.round(view.camera.x) + x / cssScale, y: Math.round(view.camera.y) + y / cssScale }),
        canvas,
      })
    : null
  const c: CoopRun = {
    client,
    runner: live,
    view,
    prediction: createPrediction(),
    driver,
    team: createTeamLayer(ui, input, driver, {
      playAgain: () => ((c.again = true), playAgain(c)),
      lobby: () => backToRoom(),
      again: () => againState(c),
      board: rankingEnabled || coopBoardsFaked() ? (back) => coopEndBoard(c.runner.game, back) : undefined,
    }),
    menu: false,
    banked: { victory: false, over: false },
    shake: createScreenShake(),
    again: false,
    net: client.state().net,
    versus:
      arena && talk
        ? {
            ui: arena,
            hud: arena.createVersusHud(ui, client === arenaClient(), goAt),
            tray: arena.createVersusTray(ui, input, (offer) => c.team.pick(localPlayer(c.view.game), offer), () => talk.busy()),
            talk,
            controls: arena.createArenaControls(ui, input, canvas, (e) => driver.send(e), () => c.menu),
            local: client === arenaClient(),
            reported: false,
            kind: matchKindOf(client, live.room),
            rp: null,
          }
        : null,
  }
  const me = localPlayer(live.game)
  // A co-op Legend room's seat whose legend the account's stored save hasn't captured plays its partner (`parseLoadout`): say so, since the run
  // then lists on no board. (A Legend room the API gave no answer for never starts: the host is told `unvouched` and tries again.)
  if (!live.game.versus && parseSettings(live.start.settings).legend === true)
    live.start.players.forEach((p, i) => {
      const asked = p.loadout.starter
      const played = live.game.players[i]?.starter
      if (typeof asked === 'string' && isLegend(asked) && played !== undefined && !isLegend(played))
        later(() => toast(ui, t().coop.lobby.legendFellBack(p.name, PLAYABLE[played].name), 6000, `legendFellBack${i}`))
    })
  // Each seat's look, in a co-op run as in the Arena, as the relay vouched for it; this player's own previews what it
  // equipped (shell state: the simulation never sees it). Dev: the tab's bots wear their own (`tabBotLook`).
  const seatLook = (p: (typeof live.start.players)[number], i: number) =>
    i === me.slot ? equippedLook() : (p.loadout.look ?? (import.meta.env.DEV ? tabBotLook(p.seat) : null))
  setLooks(live.start.players.map((p, i) => parseLook(seatLook(p, i))))
  setSeatPatterns(live.start.players.map((p, i) => (i === me.slot ? devicePattern() : parsePattern(p.loadout.pattern))))
  setLooksGame(`${live.room}:${live.start.id}`)
  run = {
    game: live.game,
    hud: coopRunHud(c),
    overlay: null,
    shown: null,
    closeText: null,
    paid: 0,
    mythical: null,
    reported: false,
    missionsBefore: missionStatus(save.missions, today()),
    recorded: null,
    unlocked: [],
    reward: 0,
    rewardEggs: 0,
    rewardItems: [],
    candies: 0,
    nuts: 0,
    hatchery: { steps: 0, eggs: 0 },
    convertedEggs: { full: [], cap: [] },
    dexBase: save.dex,
    // Co-op runs aren't ranked: the recorder only fills the run's shape.
    recorder: startRecording({ seed: live.start.seed, starter: me.starter, difficulty: live.game.difficulty, ranks: me.ranks, shiny: me.shiny, luckyEgg: false, outbreak: null, halloween: false, bag: [], view: { ...live.game.view } }),
    ranked: null,
    rank: null,
    bestBefore: save.achievements.lifetime.bestTime,
    challenge: null,
    companion: null,
    // Every teammate's family stays loaded; the cast streams in like a solo run's.
    sprites: {
      needs: live.game.versus ? VERSUS_CAST.map((dex) => ({ dex, from: 0, until: Infinity })) : castNeeds(live.game.roster, [...EXTRAS, ...natalRunExtras(live.game)]),
      always: [...new Set(live.game.players.flatMap((p) => familyDex(p.starter)))],
    },
    coop: c,
    training: null,
    rush: null,
  }
  syncSprites()
  resetMemoryPeaks()
  resetRunFrames(frames)
  awaitFirstFrame()
  leftRun = null
  syncPresence()
  // A room started on one of Natal's days plays a Christmas run too (the room's `christmas` setting).
  natalRunStarted(live.game.christmas?.day, aside)
}

/**
 * The simulation's events in co-op: the team's moments (a faint, a revive,
 * someone away or gone, the vote) the team's way; the world's and this
 * player's own as solo plays them; a teammate's own big moments (an
 * evolution, a Mega, a duo move) as a short toast (`actor`: who pushed it).
 */
const coopEvent = (r: Run, c: CoopRun, e: GameEvent, actor: number) => {
  const g = c.view.game
  if (g.versus) return versusEvent(r, g, e, actor)
  switch (e.kind) {
    case 'fainted':
    case 'revived':
    case 'left':
    case 'away':
    case 'vote':
    case 'voted':
      return teamFeedback(ui, g, localPlayer(g), e)
    case 'gameover':
      playSfx('gameOver')
      return playCry(playerCry(g))
    case 'victory':
      return playSfx('evolve')
    default:
      if (coopEventFor(g, e, actor)) handleEvent(r, e)
      else teamMoment(ui, g, actor, e)
  }
}

/** In a match, the sounds of eight Pokémon's fights: a hit, a faint, a pickup or a level-up is heard only by its player. */
const VERSUS_OWN: ReadonlySet<GameEvent['kind']> = new Set<GameEvent['kind']>(['hit', 'kill', 'pickup', 'levelup'])

/**
 * A match's events: its own moments (`versusFeedback`), this player's as solo
 * plays them, a teammate's big moments as a short toast (a rival's stay
 * theirs). No co-op faints or revives: a knockout is the match's.
 */
const versusEvent = (r: Run, g: Game, e: GameEvent, actor: number) => {
  if (isVersusEvent(e)) {
    // The seats' cosmetic effects (spawn, KO, goal) play from the same moments (`render/arenaFx.ts`).
    arenaFxEvent(g, e)
    return r.coop?.versus?.ui.versusFeedback(ui, g, e)
  }
  const me = localPlayer(g)
  switch (e.kind) {
    case 'fainted':
    case 'revived':
    case 'away':
    case 'vote':
    case 'voted':
    case 'gameover':
    case 'victory':
      return
    case 'left':
      return teamFeedback(ui, g, me, e)
  }
  if (VERSUS_OWN.has(e.kind) && actor !== me.slot) return
  if (coopEventFor(g, e, actor)) return handleEvent(r, e)
  if (g.players[actor]?.versus?.team === me.versus?.team) teamMoment(ui, g, actor, e)
}

/** Wires the co-op client's events to the shell, once. */
const watchCoop = (client: CoopClient) => {
  if (watchedClients.has(client)) return
  watchedClients.add(client)
  client.on((e) => {
    // An Arena match's client that was closed (left, or replaced by the next): nothing of it reaches the shell.
    if (client !== coopClient() && client !== arenaClient()) return
    const c = run?.coop
    switch (e.kind) {
      case 'run':
        if (e.why === 'start' && !e.runner.game.versus && client.state().room?.members.some((m) => m.seat === client.state().seat && m.host)) {
          track('coop', { step: 'start', players: e.runner.game.players.length, difficulty: e.runner.game.difficulty })
        }
        // Back in the room after a run: that run's resume or heal stays behind the room screen.
        if (!c && e.why !== 'start' && e.runner.room === leftRun?.code && e.runner.start.id === leftRun.run) return
        if (e.why === 'start' || !c || c.runner.start.id !== e.runner.start.id) void startCoopRun(client, e.runner, e.why === 'start' ? e.startsIn : null)
        else c.runner = e.runner
        return
      case 'game':
        // A restore: the runner's game is a new object; the drawn copy follows it every frame.
        if (c && run) {
          c.runner = e.runner
          run.game = e.runner.game
          c.prediction = createPrediction()
          run.shown = null
        }
        return
      case 'healed':
        reportHeal(client.state().code ?? '', e.tick, e.ms)
        return toast(ui, t().coop.healed, 2200, 'coopHealed')
      case 'slow':
        return toast(ui, t().coop.slow, 2200, 'coopSlow')
      case 'moved':
        // The room went to the relay best for the group: the link (a reload, a share) follows it.
        linkRoom(e.to)
        return syncPresence()
      case 'room':
        if (client === coopClient()) syncArenaLoadout(client, e.room)
        if (client === coopClient()) syncLegendLoadout(client, e.room)
        if (client === coopClient() && queueRoom) queueRoom = followQueueRoom(queueRoom, e.room, client.state().seat, performance.now())
        if (c) playAgain(c)
        return
      case 'status':
        syncPresence()
        // The in-page relay never closes on its own: only co-op's closes say why.
        if (e.status.kind === 'closed' && e.status.why !== 'left' && client === coopClient()) coopClosed(e.status.why)
        return
    }
  })
}

/**
 * A co-op seat's loadout from the save: the partner (`coopStarter`), its ranks,
 * its shiny, the shop's armed TMs and the evolution items owned (they play for
 * this seat as solo; nothing is used up); in a room with the Modo Lendário on (`legend`), the device's
 * legend (`roomLegend`) with the partner beside it as the fallback. A dev build
 * also claims its captured legends: only a dev relay without an API keeps the
 * claim (the relay writes the API's word otherwise).
 */
const coopLoadout = (legend = false): CoopPick => {
  const save = loadSave()
  const captured = legend ? capturedLegends(save) : []
  const carry = { tms: armedTms(save.tms, tmLimit(save.shop.level)), evo: save.evo }
  const pick = seatLoadout(save.partner, roomLegend(captured, [loadCoopLegend(), save.partner]), save.ranks, (id) => playsShiny(save, id), carry)
  return import.meta.env.DEV && captured.length > 0 ? { ...pick, legends: captured } : pick
}

/** Whether the room plays the Modo Lendário (`CoopSettings.legend`). */
const legendRoomOf = (room: RoomView | null | undefined) => room !== null && room !== undefined && parseSettings(room.settings).legend === true

/**
 * In a run room, this player's loadout follows the room's Modo Lendário: the
 * device's legend while it's on, the partner when it's off. A seat with no
 * legend captured can't stay ready in a legend room (the room says why).
 */
const syncLegendLoadout = (client: CoopClient, room: RoomView) => {
  if (parseSettings(room.settings).mode === 'versus' || room.phase === 'playing') return
  const me = room.members.find((m) => m.seat === client.state().seat)
  if (!me?.loadout) return
  const legend = legendRoomOf(room)
  const want = coopLoadout(legend)
  if (!fitsRoom(me.loadout, legend) && me.loadout.starter !== want.starter) client.setLoadout(want)
  if (legend && !isLegend(want.starter) && me.ready && !me.host) client.setReady(false)
}

/**
 * Joins a co-op room (the hub, a link, an invite, `ps.coop('join', code)`):
 * sets this player's loadout, ready unless hosting. `via` says how, for the
 * analytics (null: the room this player just created); any way in but the
 * public queue's takes this player out of the queue. The loadout is
 * `pick`, else the one the room plays: the Arena pick on Blue in an Arena
 * room, the save's partner in a co-op one.
 */
const joinCoop = async (code: string, via: 'code' | 'link' | 'invite' | 'queue' | null, pick?: CoopPick) => {
  const client = coopClient()
  if (!client) return { ok: false as const, why: 'offline' as const }
  watchCoop(client)
  leftRun = null
  queueRoom = null
  if (via !== null && via !== 'queue') {
    endCoopSearch({ result: 'room' })
    coopQueueShown?.stop()
  }
  const res = await client.join(code)
  if (!res.ok) return res
  if (via) track('coop', { step: 'join', via })
  // The room it landed in: an old link's room may have moved (`moved`).
  linkRoom(res.room.code)
  client.setLoadout(pick ?? (parseSettings(res.room.settings).mode === 'versus' ? arenaLoadout(arenaStart(), 0, equippedLook()) : coopLoadout(legendRoomOf(res.room))))
  const me = res.room.members.find((m) => m.seat === res.seat)
  if (me && !me.host) client.setReady(true)
  return res
}

/**
 * A co-op run's display frame: the stick, the presses, the lockstep, the
 * prediction, then the copy that's drawn. `realDt` is the frame's whole real
 * time: the stick's samples and the run's clock must keep up with the relay's
 * even across a long frame (the 0.1 s cap `dt` has is for drawing).
 */
const coopFrame = (r: Run, c: CoopRun, dt: number, t: number, realDt: number) => {
  const client = c.client
  const g = c.runner.game
  r.game = g
  const me = localPlayer(g)
  // The stick reads still while a menu or a screen is up (a match's pick cards wait in a tray: the Pokémon keeps moving).
  const still = c.menu || (g.versus ? g.phase !== 'playing' : phaseOf(g, me) !== 'playing')
  // A match casts its kit instead (`ui/arenaControls.ts`): its casts carry their aim.
  c.driver.advance(g, realDt, { move: still ? { x: 0, y: 0 } : input.readMove(), special: specialQueued, mega: megaQueued, tera: teraQueued, lunge: lungeQueued, casts: c.versus?.controls.take() })
  specialQueued = megaQueued = teraQueued = lungeQueued = false
  const runner = c.runner
  const st = client.state()
  const drawn = predict(c.prediction, runner, st, c.driver.frac(), dt)
  const shown = updateDrawView(c.view, runner, drawn, view, runner.acc / STEP, c.prediction.look)
  const conn = client.connection()
  // Sounds and toasts wait out a sync (the run is replaying, not happening now).
  const quiet = conn.syncing !== null
  const actors = runner.actors.splice(0)
  // The shakes wait for the camera to settle (a fainted player watches a teammate's screen).
  const shakes: ShakeEvent[] = []
  runner.events.splice(0).forEach((e, i) => {
    if (quiet) return
    if (e.kind === 'shake') shakes.push({ ...e, actor: actors[i] ?? 0 })
    else coopEvent(r, c, e, actors[i] ?? 0)
  })
  if (run !== r) return
  // Banks at the victory and at the end (deltas: a reload or a second time pays nothing).
  if (!c.banked.victory && runner.game.phase === 'victory') {
    c.banked.victory = true
    bankCoop(r, c, true)
  }
  if (!c.banked.over && coopOver(runner.game)) {
    c.banked.over = true
    bankCoop(r, c, true)
  }
  // The clock ran out: the match's end goes out (`end`); while it runs, its report is held on the device every few seconds.
  if (runner.game.versus?.result) reportVersus(c, 'quit')
  else if (c.versus && performance.now() - heldAt > HOLD_MS) holdVersus(c)
  syncOverlay(r)
  tickToasts(ui, dt, false)
  tickFlashHint(r, shown, t, phaseOf(shown, localPlayer(shown)) === 'playing')
  tickManualTip(r, shown, phaseOf(shown, localPlayer(shown)) === 'playing')
  if (!quiet && phaseOf(g, me) === 'playing') {
    announceMap(ui, r, g)
    newYearInRun(ui)
  }
  // The team's cards, the connection, the waits, and the camera: this player's, or a teammate's while fainted (`render/teamCamera.ts`).
  c.team.frame(shown, localPlayer(shown), dt, view, conn, runner.pending !== null)
  // This screen's own shake, its offset rolled once a tick (the draw would roll one every refresh).
  for (const e of shakes) feelShake(c.shake, e, runner.slot, shown.camera, shown.view)
  settleShake(c.shake, dt, runner.next, Math.random)
  shown.shake = c.shake.amount
  c.versus?.controls.frame(shown, localPlayer(shown))
  if (shown.raid.arena) frameRaid(shown, t, shown.camera.y)
  const drawAt = performance.now()
  tickArt()
  render(ctx, shown, t, { ...settings(), companion: null, mates: c.view.mates, shakeOffset: c.shake, arena: c.versus?.controls.overlay() })
  firstFrameDrawn()
  noteDraw(c.net, { renderMs: performance.now() - drawAt, dt, shake: shown.shake > 0, prediction: c.prediction })
  const stick = input.readStick()
  if (stick && shown.phase === 'playing') drawJoystick(ctx, stick, cssScale)
  r.hud.update(shown)
  if (c.versus) {
    const self = localPlayer(shown)
    c.versus.hud.update(shown, self)
    c.versus.tray.update(shown, self, c.team.holding(self) || c.menu)
    c.versus.talk.update(shown, self, c.menu)
  }
}

/* ---------------- Co-op outside a run: the hub, the room, friends, invites ---------------- */

/** Which co-op screen is up outside a run (a close lands on each its own way). `setScreen` clears it. */
let coopShown: 'hub' | 'queue' | 'room' | null = null

/** What a refused join or a closed room says. */
const closedText = (why: CloseWhy) => t().coop.closed[why]

/**
 * The co-op client closed for good (not by leaving): kicked, refused, the
 * room gone. A run or the room screen goes back to the title with a notice;
 * the hub and the queue say it in place (their join resolved with the same reason). A room
 * on a newer version of the game offers a reload, which rejoins by the link;
 * one on an older version says so (`buildRefusal`): a reload couldn't reach it.
 */
const coopClosed = (why: CloseWhy) => {
  track('coop', { step: 'fail', at: run?.coop ? 'run' : coopShown === 'room' ? 'room' : 'join', why })
  if (run?.coop) {
    reportVersus(run.coop, 'dropped')
    endRun()
  }
  removeBots()
  // Removed by a partner from the public queue: the two aren't paired again.
  if (why === 'kicked') avoidQueuePartner()
  queueRoom = null
  // The link keeps the room, so the reload joins it again on the new version.
  const code = coopClient()?.state().code ?? null
  if (why === 'version') {
    linkRoom(code)
    return showCoopUpdate()
  }
  if (why === 'build') {
    void buildRefusal().then((advice) => {
      if (advice === 'oldRoom') return closedNotice(t().coop.oldRoom)
      linkRoom(code)
      showCoopUpdate(markBuildReload)
    })
    return
  }
  closedNotice(closedText(why))
}

/** A close's notice: on the title (the hub and the queue say it in place), the room dropped from the link. */
const closedNotice = (text: string) => {
  linkRoom(null)
  if (coopShown === 'hub' || coopShown === 'queue') return
  if (!screen?.el.classList.contains('title-home')) showTitle()
  later(() => toast(ui, text, 6000, 'coopClosed'))
}

/** "Atualize o jogo": a reload brings this build's newest version (and rejoins by the link); not now goes to the title. */
const showCoopUpdate = (beforeReload: () => void = () => {}) => {
  const m = t().coop.update
  const answer = (yes: boolean) => {
    if (!yes) {
      linkRoom(null)
      return showTitle()
    }
    beforeReload()
    location.reload()
  }
  setScreen(confirmDialog(ui, input, m.title, answer, { yes: m.yes, no: m.no }))
}

const signedIn = () => accountState().kind === 'signedIn'

/** The room the player is in (or joining), for presence and friends' invites; null outside one. */
const coopRoomCode = () => {
  const st = coopClient()?.state()
  return st && (st.status.kind === 'room' || st.status.kind === 'playing' || st.status.kind === 'connecting') ? st.code : null
}

/* ---------------- Co-op's door: an account with a handle ---------------- */

/** Where co-op is headed: the hub (`room` null), or a room's link, with the @handle that sent it; `challenge`: the hub's room starts on the Desafio co-op do dia. */
type CoopDest = { room: string | null; invitedBy: string | null; challenge?: boolean }

/** Where co-op was headed when it left to sign in: the provider brings the player back to a bare page. Tab only (sessionStorage). */
const COOP_RETURN = 'ps:coopReturn'

const keepCoopReturn = (dest: CoopDest | null) => {
  try {
    if (dest) sessionStorage.setItem(COOP_RETURN, JSON.stringify(dest))
    else sessionStorage.removeItem(COOP_RETURN)
  } catch {
    // Storage blocked: back from signing in, the player opens co-op again.
  }
}

/** Where a sign in for co-op left from, read once (null: none). */
const takeCoopReturn = (): CoopDest | null => {
  try {
    const raw = sessionStorage.getItem(COOP_RETURN)
    sessionStorage.removeItem(COOP_RETURN)
    const v: unknown = raw ? JSON.parse(raw) : null
    return isRecord(v) ? { room: parseRoomCode(v.room), invitedBy: parseHandle(v.invitedBy), challenge: v.challenge === true } : null
  } catch {
    return null
  }
}

/** Co-op past its door: the hub, or that room (joined and shown; in a run, entered by snapshot). */
const openCoop = (dest: CoopDest) => {
  if (!dest.room) return showCoopHub(null, dest.challenge === true)
  void joinCoop(dest.room, 'link').then((res) => res.ok && res.room.phase !== 'playing' && !run && showRoom())
}

/**
 * Opens co-op toward `dest` (the Co-op tile: the hub; a room link: that
 * room). Co-op is for accounts with a handle, the name teammates see: a guest
 * signs in first ("Entre para jogar junto", `coopGate`; the link keeps
 * `?sala`, and the sign in's round trip comes back here, `COOP_RETURN`), and
 * an account without a handle picks one (`profileEditor`). Then it goes on.
 */
const enterCoop = (dest: CoopDest) => {
  const access = coopAccess(accountsEnabled, accountState())
  if (access === 'open') return openCoop(dest)
  if (access === 'handle') return setScreen(profileEditor(ui, input, (saved) => (saved ? enterCoop(dest) : leaveCoopDoor())))
  if (access === 'signIn') track('coop', { step: 'gate', via: dest.room ? 'link' : 'tile' })
  linkRoom(dest.room)
  keepCoopReturn(dest)
  setScreen(
    coopGate(ui, input, dest, {
      play: () => (keepCoopReturn(null), enterCoop(dest)),
      back: leaveCoopDoor,
    }),
  )
}

/** Turned back at co-op's door: nothing kept, the room's link dropped, the lobby. */
const leaveCoopDoor = () => {
  keepCoopReturn(null)
  linkRoom(null)
  showTitle({ focus: 'coop' })
}

/* ---------------- The Poké Realm ---------------- */

/** The realm's chunk once it's loaded (`realmMode`). */
let realmLoaded: typeof import('./realmMode') | null = null

/** Friends walking the realm now (seen or hiding where), for the lobby's way in: asked at most once a minute, signed in (or faked) only. */
let realmPals: { at: number; n: Promise<number> } | null = null

const realmFriendsNow = (): Promise<number> | null => {
  // The faked API (dev) lives in the realm's chunk: it answers once that's loaded; otherwise the API's word, read light.
  const faked = realmLoaded?.realmFaked() === true ? realmLoaded : null
  if (!faked && accountState().kind !== 'signedIn') return null
  if (!realmPals || performance.now() - realmPals.at > 60_000) {
    const n = faked ? faked.fetchFriends().then((got) => got?.friends.filter((f) => f.state === 'realm' || f.state === 'hidden').length ?? null) : realmFriendsCount()
    realmPals = { at: performance.now(), n: n.then((k) => k ?? 0) }
  }
  return realmPals.n
}

/** Trainers in the Realm now, for the lobby's way in: asked a moment after the lobby is up (the boot never waits on it) and at most once a minute. */
let realmCrowd: { at: number; n: Promise<number | null> } | null = null

const realmCrowdNow = (): Promise<number | null> => {
  if (!realmCrowd || performance.now() - realmCrowd.at > 60_000) {
    const faked = realmLoaded?.realmFaked() === true ? realmLoaded : null
    const asked = new Promise<void>((done) => setTimeout(done, 2500)).then(() => (faked ? faked.fetchCities().then((got) => (got ? Object.values(got.cities).reduce((sum, n) => sum + n, 0) : null)) : realmTrainersCount()))
    realmCrowd = { at: performance.now(), n: asked }
  }
  return realmCrowd.n
}

/** Today's Recados not collected yet, for the lobby's way in: asked at most once a minute, for an account with a @handle (or faked) only. */
let realmErrands: { at: number; n: Promise<number> } | null = null

const realmErrandsNow = (): Promise<number> | null => {
  const faked = realmLoaded?.realmFaked() === true ? realmLoaded : null
  if (!faked && (accountState().kind !== 'signedIn' || !accountHandle())) return null
  if (!realmErrands || performance.now() - realmErrands.at > 60_000) {
    const n = faked ? faked.fetchBook().then((b) => b?.errands.filter((e) => !e.claimed).length ?? null) : realmErrandsCount()
    realmErrands = { at: performance.now(), n: n.then((k) => k ?? 0) }
  }
  return realmErrands.n
}

/** `?realm` (or `?realm=<city>`): the Poké Realm's own link; it stays on the address while a guest signs in, so the round trip comes back to it. */
const REALM_PARAM = 'realm'

const realmLink = (on: boolean, room = '') => {
  const url = new URL(location.href)
  if (on === url.searchParams.has(REALM_PARAM) && (!on || url.searchParams.get(REALM_PARAM) === room)) return
  if (on) url.searchParams.set(REALM_PARAM, room)
  else url.searchParams.delete(REALM_PARAM)
  history.replaceState(null, '', `${url.pathname}${url.search.replace(/=(?=&|$)/g, '')}${url.hash}`)
}

/**
 * Opens the Poké Realm (`ui/realm.ts`), at `city` or the first with room. Like co-op
 * it's for accounts with a @handle: a guest signs in first ("Entre para
 * entrar no Poké Realm", `realmGate`) and an account without a handle picks
 * one. The in-page realm (`ps.realm('local')`) skips the door. `room`: where
 * to land (Natal's chalet, from the lobby's hook; the link keeps it through a
 * sign in as `?realm=chalet`); a guest on the way to the chalet peeks through
 * its window instead of the gate (`ui/chaletWindow.ts`).
 */
const enterRealm = (city: CityId | null, room: TownRoomId = LANDING) => {
  const local = isLocalRealm()
  const access = local ? 'open' : coopAccess(accountsEnabled, accountState())
  if (access === 'handle') return setScreen(profileEditor(ui, input, (saved) => (saved ? enterRealm(city, room) : showTitle({ focus: 'realm' }))))
  if (access !== 'open') {
    if (room === 'chalet') return showChaletWindow('guest')
    realmLink(true)
    return setScreen(realmGate(ui, input, { play: () => enterRealm(city), back: () => (realmLink(false), showTitle({ focus: 'realm' })) }))
  }
  showRealm(city, room)
}

/** Natal's chalet through its window, on its own over the meadow: a guest's peek with the invite, or (`account`) the presents opened from there when the Realm has no room. */
const showChaletWindow = (mode: 'guest' | 'account', note?: string) => {
  realmLink(false)
  setScreen(openChaletWindow(ui, input, { mode, close: () => showTitle(), ...(mode === 'guest' && accountsEnabled ? { signIn: chaletSignIn } : {}), ...(note ? { note } : {}) }))
}

/** A guest takes the chalet's invite: the account is made (the link keeps `?realm=chalet` through a provider's round trip) and they walk straight in. */
const chaletSignIn = () => {
  realmLink(true, 'chalet')
  asking?.dispose()
  asking = askSignIn(ui, input, {
    why: chaletWords().window.why,
    place: null,
    back: () => ((asking = null), realmLink(false)),
    done: () => ((asking = null), chaletStep('account'), enterRealm(null, 'chalet')),
  })
}

// Natal's way from the lobby to the chalet (`ui/chaletWay.ts`) asks the shell where the player stands.
setChaletShell({
  access: () => (isLocalRealm() ? 'realm' : !accountsEnabled ? 'closed' : accountState().kind !== 'signedIn' ? 'guest' : realmUrl() ? 'realm' : 'window'),
  enter: () => enterRealm(null, 'chalet'),
  signIn: chaletSignIn,
})

/** The Poké Realm's code (`realmMode.ts`), a chunk of its own: it loads as a player goes in (and is kept, for the lobby's dev fakes). */
const realmMode = () => import('./realmMode').then((m) => (realmLoaded = m))

/** The realm's screen once it's up (the dev console's `ps.realm('walk', …)` walks it). */
let realmShown: ReturnType<typeof import('./ui/realm').openRealm> | null = null

const showRealm = (city: CityId | null, room: TownRoomId = LANDING) => {
  if (!realmUrl()) return toast(ui, t().realm.off, 4000, 'realmOff')
  realmLink(false)
  endRun()
  const back = () => showTitle({ focus: 'realm' })
  const go = (m: Awaited<ReturnType<typeof realmMode>>) => {
    // A realm URL always makes a client; the check keeps the types honest.
    const client = m.realmClient()
    if (!client) return back()
    setScreen(
      (realmShown = m.openRealm(
        ui,
        input,
        {
          client,
          scale: () => cssScale,
          handle: accountHandle() ?? 'you',
          back,
          openRoom: (mode) => realmRoom(mode),
          showRoom: () => showRoom(),
          joinRoom: (_mode, code) => void joinCoop(code, 'link').then((res) => (res.ok ? showRoom() : (toast(ui, closedText(res.why), 4000, 'realmParty'), showRealm(null)))),
          // Down the Game Corner's stairs: the partner select, and the run picked there opens the Hideout's hatch (the pass, `game/hideoutPass.ts`).
          hideout: () => showMenu(),
          chaletFull: () => showChaletWindow('account', chaletWords().window.full),
          gifts: showGifts,
        },
        city,
        room,
      )),
    )
  }
  setScreen(lazyStep(ui, realmMode, go, back))
}

/** A portal's room: made and joined through co-op as the hub's "Criar sala" does (an Arena one in Arena mode, the player on Blue with the Arena's pick). The code, or null. */
const realmRoom = async (mode: PartyMode): Promise<string | null> => {
  const client = coopClient()
  if (!client) return null
  watchCoop(client)
  const made = await client.create()
  if (!made.ok) return null
  const res = await joinCoop(made.code, null, mode === 'arena' ? arenaLoadout(arenaStart(), 0, equippedLook()) : undefined)
  if (!res.ok) return null
  track('coop', { step: 'create', relay: made.home, ...(made.overflow ? { overflow: made.overflow } : {}) })
  client.setSettings(mode === 'arena' ? { difficulty: loadSave().difficulty, mode: 'versus', format: 'standard' } : { difficulty: loadSave().difficulty })
  return made.code
}

const devMinigame = async (game: unknown, how?: 'auto') => {
  const { isMinigameId, MINIGAME_IDS } = await import('./data/minigames')
  if (!isMinigameId(game)) return `ps.minigame: ${MINIGAME_IDS.join(', ')}`
  const { openGame } = await import('./realm/games/registry')
  ;(await import('./realm/games/localTable')).localTableDev.autopilot = how === 'auto'
  const save = loadSave()
  let screen: { dispose: () => void } | null = null
  screen = await openGame(document.body, game, { input, partner: save.partner, shiny: false, realm: null, table: null, you: 0, close: () => screen?.dispose() })
  return screen
}

/**
 * Dev: `ps.realm('local')` opens the realm on the in-page host with bots and
 * the faked API (`realmShell.ts`), `('off')` back to the relay, `('fake')`
 * fakes only the API (`fakeRealm`), `('city', 'cerulean')` goes straight into
 * a city, `('walk', '110,280')` walks the trainer to a point of its room (as a
 * tap would: scripted shots get to a spot, like the café's game tables),
 * `('table', 'cafe-2 fourInRow')` sends two bots to play at a game table (the game optional); no argument
 * prints the state; `('room', 'arcade')` walks the open town's trainer into a room; `('friends')` opens
 * Amigos no Realm (the faked friends: the in-page realm's Misty, Brock and Dawn where they walk, May
 * in a full arcade, `realm/api.ts`); `('invite', 'misty')` has that bot invite you to its base;
 * `('visit', 'ash')` goes into a base (`ps.realm('fake')` gives every handle the demo base, `realm/demoBases.ts`);
 * `('hour', 'tide')` runs a Hora do Realm on this screen only (`null` back to the clock).
 * `('book')` opens the Livro de Estampas, `('stamp', id)` earns a stamp (`'bot'`: a bot of the room does) and `('errands')` finishes today's Recados.

 */
const devRealm = async (cmd?: string, arg?: string | null) => {
  const { devErrands, devRealmRoom, devStamp, fakeRealm, openRealmBook, realmDevState, realmInviteFrom, stageRealmTable, useLocalRealm } = await realmMode()
  switch (cmd) {
    case 'local':
      useLocalRealm(true)
      return showRealm(isCityId(arg) ? arg : null)
    case 'off':
      useLocalRealm(false)
      return realmDevState()
    case 'fake':
      fakeRealm(arg !== 'off', accountHandle() ?? 'you')
      return realmDevState()
    case 'city':
      return isCityId(arg) ? enterRealm(arg) : 'ps.realm: city id (pallet, cerulean…)'
    case 'table': {
      // `ps.realm('table', 'cafe-2 fourInRow')`: two bots go and play there (to watch, or take a seat when one stands); the game is optional.
      const [table, game] = (arg ?? 'cafe-2').split(' ')
      return `${stageRealmTable(table ?? 'cafe-2', game)} bots on their way`
    }
    case 'walk': {
      // `ps.realm('walk', '110,280')`: the trainer walks there as a tap would (a straight walk, sliding along what's in the way).
      const [x, y] = (arg ?? '').split(',').map(Number)
      if (!realmShown?.el.isConnected || !Number.isFinite(x) || !Number.isFinite(y)) return 'ps.realm: walk "x,y" in the realm'
      return realmShown.walkTo(x!, y!)
    }
    case 'hour': {
      // `ps.realm('hour', 'tide')` runs that Hora do Realm on this screen only, `('hour', 'tide soon')` counts down to one 12 minutes away, `('hour', null)` back to the clock.
      const [kind = '', soon] = (arg ?? '').split(' ')
      if (kind !== '' && !isHourKind(kind)) return 'ps.realm: hour (tide, storm, tables, or null)'
      return forceHour(kind === '' ? null : kind, soon ? 12 * 60_000 : 0)
    }
    case 'room':
      return isTownRoomId(arg) ? devRealmRoom(arg) : `ps.realm: room (${TOWN_ROOMS.join(', ')})`
    case 'friends':
      return screen === realmShown && realmShown ? realmShown.friends() : 'ps.realm: open the realm first'
    case 'invite':
      // `ps.realm('invite', 'misty')`: that bot of the in-page realm invites you to its base.
      return realmInviteFrom(arg ?? 'misty') ? 'invited' : 'ps.realm: no such bot in the in-page realm'
    case 'book':
      // `ps.realm('book')`: the Livro de Estampas, over the town or, outside it, on its own with the faked API.
      if (screen === realmShown && realmShown) return realmShown.book()
      fakeRealm(true, accountHandle() ?? 'you')
      return setScreen(openRealmBook(ui, input, { close: () => showTitle() }))
    case 'stamp':
      // `ps.realm('stamp', 'wetFeet')`: earns it as the relay would tell it (the next unheld one without an id; `'bot'`: a bot of the room earns one).
      return devStamp(arg ?? undefined)
    case 'errands':
      // `ps.realm('errands')`: today's Recados all finish, and the town's told.
      return devErrands()
    case 'visit':
      // `ps.realm('visit', 'ash')`: into @ash's base, as the board's Visit would.
      if (screen !== realmShown || !realmShown || !arg) return 'ps.realm: visit "handle" in the realm'
      return realmShown.visit(arg)
    default:
      return realmDevState()
  }
}

/** Leaves room `code` when the screen that was joining it is gone (nothing if the client is elsewhere by now). */
const abandonRoom = (client: CoopClient, code: string) => {
  if (client.state().code !== code) return
  client.leave()
  queueRoom = null
  linkRoom(null)
}

/** "Criar sala": makes a room on `settings`, joins it and shows it, while the screen that asked is still `up`. Null when it went through, else what to say. */
const makeRoom = async (client: CoopClient, up: () => boolean, settings: CoopSettings): Promise<string | null> => {
  const made = await client.create()
  if (!up()) return null
  if (!made.ok) {
    track('coop', { step: 'fail', at: 'create', why: made.why })
    return t().coop.createFailed[made.why]
  }
  const res = await joinCoop(made.code, null)
  if (!up()) {
    if (res.ok) abandonRoom(client, made.code)
    return null
  }
  if (!res.ok) return closedText(res.why)
  track('coop', { step: 'create', relay: made.home, ...(made.overflow ? { overflow: made.overflow } : {}) })
  client.setSettings(settings)
  showRoom()
  return null
}

/* ---------------- The public queue (Encontrar parceiro) ---------------- */

/** The queue's screen, while it's the one up. */
let coopQueueShown: CoopQueueScreen | null = null

/** The room the public queue put this player in, as they follow its partner; null in any other room, or none. */
let queueRoom: QueueRoom | null = null

/** Rooms of the queue whose other player this one removed, or was removed by: the matchmaker never pairs the two again (`avoid`). Kept while the page is open. */
const avoided: string[] = []

const avoidQueuePartner = () => {
  if (queueRoom && !avoided.includes(queueRoom.code)) avoided.push(queueRoom.code)
}

/** The search on, for its `coop_queue`: what was asked for and since when (performance.now() ms). */
let coopSearch: { search: CoopSearch; at: number } | null = null

/** Sends the search's `coop_queue`, once, as it ends. */
const endCoopSearch = (end: CoopQueueEnd, beacon = false) => {
  const c = coopSearch
  if (!c) return
  coopSearch = null
  track('coop_queue', { seconds: Math.round((performance.now() - c.at) / 1000), difficulty: c.search.difficulty, any: c.search.any ? 1 : 0, legend: c.search.legend ? 1 : 0, ...end }, { beacon })
}

/** Closes that would only happen again with another partner: this player's version, their account, or another tab of theirs. */
const FINAL_CLOSES: ReadonlySet<CloseWhy> = new Set<CloseWhy>(['build', 'version', 'auth', 'signIn', 'replaced'])

/** Encontrar parceiro (`ui/coopQueue.ts`), from the hub; `go`: searching at once, as this device last did. */
const showCoopQueue = (go = false) => {
  const client = coopClient()
  const deps = coopQueueDeps()
  if (!client || !deps) return toast(ui, t().coop.off, 4000, 'coopOff')
  endRun()
  watchCoop(client)
  client.warm()
  // A room this tab was still in: left, the queue makes the next one.
  if (coopRoomCode() !== null) client.leave()
  queueRoom = null
  linkRoom(null)
  const up = () => coopQueueShown === shown && screen === shown
  /** The pair's room, joined and shown; a player who cancelled meanwhile leaves it. */
  const matched = async (room: string, far: boolean): Promise<MatchJoin> => {
    const mine = ++match
    const res = await joinCoop(room, 'queue')
    if (!up() || mine !== match) {
      if (res.ok) abandonRoom(client, res.room.code)
      return 'stop'
    }
    if (!res.ok) return FINAL_CLOSES.has(res.why) ? 'stop' : 'retry'
    const now = performance.now()
    queueRoom = followQueueRoom({ code: room, far, seen: false, aloneSince: now }, client.state().room ?? res.room, res.seat, now)
    // The partner may have started already: the run comes in by itself.
    if (!run) showRoom()
    return 'in'
  }
  /** The match being joined, counted: a cancel moves on, and whatever its join brings is left. */
  let match = 0
  const shown = coopQueueScreen(
    ui,
    input,
    loadSearch(loadSave().difficulty),
    {
      queue: (search, on) => {
        coopSearch ??= { search, at: performance.now() }
        const ticket = joinCoopQueue(deps, search, avoided, (e) => {
          if (e.t === 'matched') endCoopSearch({ result: 'matched', far: e.far ? 1 : 0 })
          if (e.t === 'refused' || e.t === 'gone') endCoopSearch({ result: e.t, why: e.why })
          on(e)
        })
        return {
          takeAny: () => {
            if (coopSearch) coopSearch.search = { ...coopSearch.search, any: true }
            ticket.takeAny()
          },
          cancel: () => {
            ticket.cancel()
            endCoopSearch({ result: 'cancelled' })
          },
        }
      },
      matched,
      unmatch: () => {
        match++
        if (coopRoomCode() !== null) client.leave()
        linkRoom(null)
      },
      keep: saveSearch,
      pick: coopLoadout,
      hasLegend: capturedLegends(loadSave()).length > 0,
      invite: (search) => {
        endCoopSearch({ result: 'link' })
        return makeRoom(client, up, { difficulty: search.difficulty, ...(search.legend && { legend: true }) })
      },
      solo: () => {
        endCoopSearch({ result: 'solo' })
        showMenu()
      },
      reload: () => location.reload(),
      back: () => showCoopHub(),
    },
    go,
  )
  setScreen(shown)
  coopQueueShown = shown
  coopShown = 'queue'
}

/** Jogar junto from the lobby's tile: create a room or join one by code (`code` prefills it); `challenge`: the room made starts on the Desafio co-op do dia. */
const showCoopHub = (code: string | null = null, challenge = false) => {
  const client = coopClient()
  if (!client) return toast(ui, t().coop.off, 4000, 'coopOff')
  endRun()
  watchCoop(client)
  // Where a room made from here would go (São Paulo or Cloudflare) is measured now, so "Criar sala" doesn't wait on it.
  client.warm()
  // "Voltar" while a room is being made or joined: the hub is gone, so the room it got is left, never shown.
  const up = () => screen === hub
  const hub = coopHub(
    ui,
    input,
    {
      find: challenge ? null : () => showCoopQueue(),
      create: () => makeRoom(client, up, { difficulty: loadSave().difficulty, ...(challenge && { challenge: brasiliaDay(new Date()) }) }),
      join: async (code) => {
        const res = await joinCoop(code, 'code')
        if (!up()) {
          if (res.ok) abandonRoom(client, code)
          return null
        }
        // A room on an older version: no reload reaches it (a newer one's reload dialog replaces the hub).
        if (!res.ok && res.why === 'build' && (await buildRefusal()) === 'oldRoom') return t().coop.oldRoom
        if (!res.ok) return closedText(res.why)
        showRoom()
        return null
      },
      friends: signedIn() ? () => showFriends(() => showCoopHub(null, challenge)) : null,
      back: () => (challenge ? showChallenge('coop') : showTitle({ focus: 'coop' })),
    },
    code,
    challenge,
  )
  setScreen(hub)
  coopShown = 'hub'
}

/** The room screen, while the client is in a room (else the title). */
const showRoom = () => {
  const client = coopClient()
  const status = client?.state().status.kind
  if (!client || status === 'closed' || status === 'idle') return showTitle()
  endRun()
  setScreen(
    coopRoom(ui, input, client, {
      partner: () => showCoopPartner(),
      arena: () => showArenaRoomPick(),
      friends: signedIn() ? () => showFriends(showRoom) : null,
      leave: () => leaveCoopRun(),
      rejoin: () => {
        const runner = client.state().runner
        if (!runner) return
        leftRun = null
        void startCoopRun(client, runner)
      },
      hasLegend: () => capturedLegends(loadSave()).length > 0,
      queued: () => queueRoom,
      kicked: avoidQueuePartner,
      findOther: () => (removeBots(), showCoopQueue(true)),
    }),
  )
  coopShown = 'room'
}

/**
 * The partner select for the room: the pick becomes this player's loadout (and
 * the saved partner), then back to the room. A room with the Modo Lendário on
 * picks among the captured legends only, kept as this device's room legend
 * (`saveCoopLegend`): the saved partner stays the seat's regular fallback.
 */
const showCoopPartner = () => {
  const legendRoom = legendRoomOf(coopClient()?.state().room)
  // Outside a legend room the select has no Lendários tab; `coopStarter` keeps the type honest.
  const pick = (id: PlayableId) => {
    if (isLegend(id)) saveCoopLegend(id)
    else updateSave((s) => ({ ...s, partner: coopStarter(id) }))
    coopClient()?.setLoadout(coopLoadout(legendRoom))
    setTimeout(showRoom, 250)
  }
  /** Back without a pick: TMs armed or disarmed on the select still reach the seat's loadout. */
  const back = () => {
    const client = coopClient()
    const mine = client?.state().room?.members.find((m) => m.seat === client.state().seat)?.loadout
    const want = coopLoadout(legendRoom)
    if (client && mine && `${parseLoadout(mine).tms ?? []}` !== `${want.tms ?? []}`) client.setLoadout(want)
    showRoom()
  }
  const save = loadSave()
  const select = starterSelect(
    ui,
    input,
    {
      pick,
      back,
      settings: () => setScreen(openSettings(ui, input, () => showCoopPartner())),
      // A hatch's "Jogar com" takes the newcomer into the room, never into a solo run.
      incubator: () => showIncubator(() => showCoopPartner(), pick),
    },
    (legendRoom ? roomLegend(capturedLegends(save), [loadCoopLegend(), save.partner]) : null) ?? coopStarter(save.partner),
    { coop: true, coopLegends: legendRoom },
  )
  setScreen(select)
}

/** Amigos (from the hub or the room); `back` reopens where it came from. Invites go into the room the player is in. */
const showFriends = (back: () => void) => setScreen(friendsScreen(ui, input, { room: coopRoomCode, onClose: back }))

/**
 * Tells friends what this player is doing: signed-in players only, in a
 * build with co-op, and the heartbeats stop with the page hidden
 * (`net/friends.ts`). A run hides a waiting invite.
 */
const syncPresence = () => {
  const code = coopRoomCode()
  if (run) invite?.dispose()
  if (!signedIn() || !coopUrl()) return setActivity(null)
  setActivity(run ? 'run' : code ? 'room' : 'lobby', code)
}

/** The friend's invite on screen, and every invite already shown (each shows once). */
let invite: ReturnType<typeof inviteBanner> | null = null
const shownInvites = new Set<string>()

/** Shows the newest invite worth it, outside runs and rooms: Entrar joins the friend's room. */
const offerInvites = (invites: readonly CoopInvite[]) => {
  if (run || invite?.el.isConnected || coopRoomCode() !== null || !coopUrl()) return
  const next = freshInvites(invites, shownInvites, null, Date.now())[0]
  if (!next) return
  shownInvites.add(next.id)
  invite = inviteBanner(ui, next, {
    join: async () => {
      void dismissInvite(next.id)
      const res = await joinCoop(next.room, 'invite')
      if (res.ok && res.room.phase !== 'playing') showRoom()
    },
    later: () => void dismissInvite(next.id),
  })
}

/* ---------------- Arena (Versus) ---------------- */

/** The Arena's screens (`arenaMode.ts`), a chunk of their own: loaded as a player opens the Arena or a match starts, kept after. */
type ArenaMode = typeof import('./arenaMode')
let arenaMode: ArenaMode | null = null
const loadArena = async () => (arenaMode ??= await import('./arenaMode'))

/** Goes on with the Arena's screens: at once when they're here, else over the loading line once they land (a failed load: the lobby). */
const withArena = (go: (a: ArenaMode) => void) => {
  if (arenaMode) return go(arenaMode)
  setScreen(lazyStep(ui, loadArena, go, () => showTitle({ focus: 'arena' })))
}

/** The Pokémon the Arena opens on: the last one taken there, else the lobby's partner when it's a starter. */
const arenaStart = () => arenaPick(loadSave().partner)

/** The name a match against bots shows for this player: the account's @handle, else "Você". */
const arenaName = () => {
  const handle = accountHandle()
  return handle ? `@${handle}` : t().versus.you
}

/** Whether this page load reported the Arena opening (`arena_open`, once whatever the opens after). */
let arenaOpened = false

const reportArenaOpen = (screen: 'arena' | 'hub') => {
  if (arenaOpened) return
  arenaOpened = true
  track('arena_open', { screen, account: coopAccess(accountsEnabled, accountState()) === 'open' ? 1 : 0 })
}

/** The Arena's screen (the lobby's tile): pick a Pokémon and a format, then bots (at once, no account), the public queue (Casual, Ranqueada) or friends (an Arena room); or its hub. */
const showArena = () =>
  withArena((a) => {
    endRun()
    reportArenaOpen('arena')
    const relay = coopUrl() !== null
    setScreen(
      a.arenaScreen(ui, input, arenaStart(), {
        bots: (id, format) => guideFirst(format, () => void playArenaBots(id, format)),
        queue: relay ? (id, kind, format) => guideFirst(format, () => enterArenaQueue(id, kind, format)) : null,
        friends: relay ? (id, format) => guideFirst(format, () => void openArenaRoom(id, format)) : null,
        needsAccount: coopAccess(accountsEnabled, accountState()) !== 'open',
        hub: () => showArenaHub('profile'),
        guide: (format) => showArenaGuide(format, false, () => showArena()),
        shop: () => showBoutique('shop', () => showArena()),
        back: () => showTitle({ focus: 'arena' }),
      }),
    )
  })

/**
 * The Arena's hub (`ui/arenaHub.ts`) on `tab`: profile, season, ranking,
 * history, rules or the look worn (Visual). The Arena screen opens it; Voltar goes back to the Arena screen. Its
 * Loja is the Boutique's (`showBoutique`), which comes back to the hub.
 */
const showArenaHub = (tab: ArenaHubTab = 'profile') => {
  if (tab === 'shop') return showBoutique('shop', () => showArenaHub('profile'))
  withArena((a) => {
    endRun()
    reportArenaOpen('hub')
    setScreen(
      a.arenaHub(ui, input, tab, {
        back: () => showArena(),
        signIn: accountsEnabled ? (on) => askAccount('arena', { to: 'arena', tab: on }, () => showArenaHub(on)) : null,
        pick: arenaStart(),
        keepPick: keepArenaPick,
        shop: (from) => showBoutique('shop', () => showArenaHub(from)),
        guide: () => showArenaGuide(arenaFormat(), false, () => showArenaHub('rules')),
      }),
    )
  })
}

/**
 * Como jogar a Arena (`ui/arenaGuide.ts`) on `format`, marked seen as it
 * closes (read through or skipped), then `then`. `first`: opened by itself
 * before the first match (Pular, and Jogar! on its last page).
 */
const showArenaGuide = (format: ArenaFormat, first: boolean, then: () => void) =>
  withArena((a) => {
    setScreen(a.arenaGuide(ui, input, { format, first, done: () => (markArenaGuideSeen(), then()) }))
  })

/** Before an Arena match from the Arena screen: the guide first when this player never saw it (`arenaGuideDue`), then the match. */
const guideFirst = (format: ArenaFormat, play: () => void) => (arenaGuideDue() ? showArenaGuide(format, true, play) : play())

/** The public queue's match this tab was sent to (`matched`): its room, how it counts (for the end screen and analytics), the queue it was asked from and its format. */
let queueMatch: { room: string; kind: QueueKind; asked: QueueKind; format: ArenaFormat } | null = null

/**
 * A public queue's match ends for good (the matchmaker's room has no next
 * match): "Jogar de novo" queues again for the same kind with the same
 * Pokémon, "Revanche com o time" queues as a party with the teammates who
 * press it too (`rematchParty`; only with teammates still in the match),
 * "Voltar ao lobby" goes back to the Arena. Null for any other match.
 */
const queueMatchEnd = (c: CoopRun, me: Player) => {
  const kind = c.versus?.kind
  if (kind !== 'casual' && kind !== 'ranked') return null
  const asked = queueMatch?.room === c.runner.room ? queueMatch.asked : kind
  const format = c.runner.game.versus?.format ?? 'standard'
  const leave = () => {
    endRun()
    coopClient()?.leave()
    linkRoom(null)
  }
  const requeue = (party: QueueParty | null) => (leave(), isVersusPick(me.starter) ? playArenaQueue(me.starter, asked, format, party) : showArena())
  const party = rematchParty(c.runner.game, c.runner.room, c.runner.start.id, me)
  return {
    again: () => requeue(null),
    lobby: () => (leave(), showArena()),
    ...(party.size > 1 && { team: () => requeue(party) }),
  }
}

/**
 * The party a public match's team queues as for its rematch: a code every
 * teammate's screen builds alike from the match (its room, run and team: the
 * matchmaker keeps one code's tickets on one team) and the humans still on
 * the team at the end, so the matchmaker waits a moment for all of them
 * (`ARENA_RANKED.queue.partyGrace`).
 */
const rematchParty = (g: Game, room: string, run: number, me: Player): QueueParty => {
  const team = me.versus?.team ?? 0
  return { code: `rm-${room}-${run}-${team}`.slice(0, 32), size: g.players.filter((p) => p.versus?.team === team && !p.versus.bot && !p.gone).length }
}

/** Where a match came from: against bots (practice), the public queue's (as matched, or as its room says), or a friends' room. */
const matchKindOf = (client: CoopClient, room: string): MatchKind => {
  if (client === arenaClient()) return 'practice'
  if (queueMatch?.room === room) return queueMatch.kind
  const queue = client.state().room?.settings.queue
  return queue === 'ranked' || queue === 'casual' ? queue : 'room'
}

/** The ticket in the public queue, while one waits. */
let queueTicket: QueueHandle | null = null

/** The queue attempt waiting for its answer, for its `arena_queue`: the kind asked and its format, since when (performance.now() ms) and the most humans the screen found. */
let queueAttempt: { kind: QueueKind; format: ArenaFormat; at: number; found: number } | null = null

/** Sends the queue attempt's `arena_queue`, once, as it resolves (`humans`: the match's; null: the most found). */
const endQueueAttempt = (end: QueueEnd, humans: number | null = null, beacon = false) => {
  const a = queueAttempt
  if (!a) return
  queueAttempt = null
  track('arena_queue', { kind: a.kind, format: a.format, seconds: Math.round((performance.now() - a.at) / 1000), humans: humans ?? a.found, ...end }, { beacon })
}

/** Drops the ticket; a wait still on was the player's cancel. */
const leaveQueue = () => {
  queueTicket?.cancel()
  queueTicket = null
  endQueueAttempt({ result: 'cancelled' })
}

/**
 * Casual or Ranqueada: co-op's door first (an account with a handle: the
 * Arena's own sign-in, or the handle picker), then the queue.
 */
const enterArenaQueue = (id: VersusPick, kind: QueueKind, format: ArenaFormat) => {
  const access = coopAccess(accountsEnabled, accountState())
  if (access === 'open') return playArenaQueue(id, kind, format)
  if (access === 'handle') return setScreen(profileEditor(ui, input, (saved) => (saved ? enterArenaQueue(id, kind, format) : showArena())))
  setScreen(arenaGate(ui, input, { play: () => enterArenaQueue(id, kind, format), back: () => showArena() }))
}

/** How long after a match is found the room's start may take before the room screen shows instead (ms): the room is there, its match may not start. */
const MATCH_START_MS = (ARENA_RANKED.queue.joinTimeout + 15) * 1000

/**
 * The public queue (`arena/queue.ts`): a ticket to the matchmaker while the
 * queue screen (`arenaQueueLive`) shows the wait. On `matched`, the room the
 * matchmaker made (locked, its seats' teams set) is joined with this
 * player's Pokémon on the side it was given, ready; the relay starts the
 * match by itself and its `run` event brings it in (`startCoopRun`).
 */
const playArenaQueue = (id: VersusPick, asked: QueueKind, format: ArenaFormat, party: QueueParty | null = null) =>
  withArena((a) => {
    // Ranqueada is only in a ranked format: a 3v3 ticket queues Casual.
    const kind: QueueKind = ARENA_FORMATS[format].ranked ? asked : 'casual'
    const client = coopClient()
    const deps = arenaQueueDeps()
    if (!client || !deps) return toast(ui, t().coop.off, 4000, 'coopOff')
    leaveQueue()
    closeArenaClient()
    // A co-op room this tab was still in: left, the queue makes the next one.
    if (coopRoomCode() !== null) {
      client.leave()
      linkRoom(null)
    }
    watchCoop(client)
    const back = (why: string | null) => {
      leaveQueue()
      if (why) toast(ui, why, 4000, 'arenaQueue')
      showArena()
    }
    const waiting = a.arenaQueueLive(ui, input, { name: arenaName(), pick: id }, kind, format, () => back(null))
    setScreen(waiting)
    queueAttempt = { kind, format, at: performance.now(), found: 1 }
    const ticket = joinQueue(deps, { kind, format, starter: id, party }, (e) => {
      if (queueTicket !== ticket) return
      const q = t().versus.queue
      if (e.t === 'queued') {
        if (queueAttempt) queueAttempt.found = Math.max(queueAttempt.found, e.found)
        return waiting.update(e)
      }
      queueTicket = null
      if (e.t === 'lost') {
        endQueueAttempt({ result: 'lost' })
        return back(q.lost)
      }
      if (e.t === 'refused') {
        endQueueAttempt({ result: 'refused', why: e.why })
        // Fair Play shut the Ranqueada: the screen says why and offers a Casual instead.
        if (e.why === 'fairPlay') return waiting.blocked(e.fairPlay, () => enterArenaQueue(id, 'casual', format))
        return back(q.refused[e.why])
      }
      endQueueAttempt({ result: 'matched', downgraded: kind === 'ranked' && !e.ranked ? 1 : 0 }, e.humans)
      waiting.found(e)
      queueMatch = { room: e.room, kind: e.ranked ? 'ranked' : 'casual', asked: kind, format }
      void joinQueueMatch(client, e.room, id, e.team, waiting)
  })
  queueTicket = ticket
  })

/** Joins the room a queue match was made in, ready, and waits for its start; one that doesn't start in time shows its room. */
const joinQueueMatch = async (client: CoopClient, room: string, id: VersusPick, team: Team, waiting: Screen) => {
  leftRun = null
  const res = await client.join(room)
  if (screen !== waiting) return
  if (!res.ok) {
    toast(ui, closedText(res.why), 4000, 'arenaQueue')
    return showArena()
  }
  linkRoom(res.room.code)
  client.setLoadout(arenaLoadout(id, team, equippedLook()))
  client.setReady(true)
  setTimeout(() => screen === waiting && run?.coop?.runner.room !== room && showRoom(), MATCH_START_MS)
}

/**
 * A match against bots: an in-page relay (`coop/localRelay.ts`) and a client
 * on it run it through co-op's path (lockstep, prediction, draw view), so
 * guests play too. The matchmaking screen (`ui/arenaQueue.ts`) shows while
 * the room is made, joined and set to Versus with this player's Pokémon on
 * Blue; once its seats have filled, "Partida encontrada!" and the start; the
 * `run` event brings the match in. Cancel drops the relay.
 */
const playArenaBots = (id: VersusPick, format: ArenaFormat, map: MapId | null = null) => withArena((a) => void botsMatch(a, id, format, map))

const botsMatch = async (a: ArenaMode, id: VersusPick, format: ArenaFormat, map: MapId | null) => {
  // A co-op room this tab was still in: left, the Arena runs alone.
  const net = coopClient()
  if (net && coopRoomCode() !== null) {
    net.leave()
    linkRoom(null)
  }
  const client = openArenaClient(arenaName())
  watchCoop(client)
  const queue = a.arenaQueue(ui, input, { name: arenaName(), pick: id }, format, () => {
    closeArenaClient()
    showArena()
  })
  setScreen(queue)
  const failed = () => {
    closeArenaClient()
    toast(ui, t().coop.closed.unavailable, 4000, 'arenaFailed')
    showArena()
  }
  const made = await client.create()
  if (arenaClient() !== client) return
  if (!made.ok) return failed()
  const res = await client.join(made.code)
  if (arenaClient() !== client) return
  if (!res.ok) return failed()
  client.setSettings({ difficulty: 'normal', mode: 'versus', format, ...(map && { map }) })
  client.setLoadout(arenaLoadout(id, 0, equippedLook()))
  await queue.filled()
  if (arenaClient() !== client) return
  await queue.found()
  if (arenaClient() !== client) return
  client.start()
}

/**
 * Jogar com amigos: an Arena room on the co-op relay. Co-op's door first (an
 * account with a handle: past it, the hub, where the room's host switches it
 * to Arena); open, a room is made in Arena mode with this player on Blue.
 */
const openArenaRoom = async (id: VersusPick, format: ArenaFormat) => {
  if (coopAccess(accountsEnabled, accountState()) !== 'open') return enterCoop({ room: null, invitedBy: null })
  const client = coopClient()
  if (!client) return toast(ui, t().coop.off, 4000, 'coopOff')
  closeArenaClient()
  watchCoop(client)
  const made = await client.create()
  if (!made.ok) {
    track('coop', { step: 'fail', at: 'create', why: made.why })
    toast(ui, t().coop.createFailed[made.why], 4000, 'arenaFailed')
    return showArena()
  }
  // The seat takes the Arena pick as it joins, before the room turns Arena: a co-op loadout there would be swapped by `syncArenaLoadout`.
  const res = await joinCoop(made.code, null, arenaLoadout(id, 0, equippedLook()))
  if (!res.ok) {
    toast(ui, closedText(res.why), 4000, 'arenaFailed')
    return showArena()
  }
  track('coop', { step: 'create', relay: made.home, ...(made.overflow ? { overflow: made.overflow } : {}) })
  client.setSettings({ difficulty: loadSave().difficulty, mode: 'versus', format })
  showRoom()
}

/** The Arena's picker for the room's Pokémon: the pick goes to the room (on the side this player is on), then back to the room. */
const showArenaRoomPick = () => {
  const client = coopClient()
  const st = client?.state()
  const loadout = st?.room?.members.find((m) => m.seat === st.seat)?.loadout
  const team = loadout ? (parseLoadout(loadout).team ?? 0) : 0
  withArena((a) =>
    setScreen(
      a.arenaScreen(ui, input, arenaStart(), {
        choose: (id) => {
          client?.setLoadout(arenaLoadout(id, team, equippedLook()))
          setTimeout(showRoom, 150)
        },
        back: () => showRoom(),
      }),
    ),
  )
}

/**
 * In a room playing Arena, this player's loadout must be an Arena one: a
 * starter from the roster and a side. A co-op one (the host switching the
 * room to Arena) takes the Arena pick on Blue (`arenaSeat`).
 */
const syncArenaLoadout = (client: CoopClient, room: RoomView) => {
  if (parseSettings(room.settings).mode !== 'versus') return
  // The match's screens, ahead of its start (`startCoopRun` waits for them otherwise).
  void loadArena().catch(() => {})
  const me = room.members.find((m) => m.seat === client.state().seat)
  if (!me?.loadout) return
  const next = arenaSeat(parseLoadout(me.loadout), arenaStart(), equippedLook())
  if (next) client.setLoadout(next)
}

/** The species a match shows besides its players: every map's camps' and the objectives'. */
const VERSUS_CAST = [...new Set([...Object.values(MAPS).flatMap((map) => map.camps.map((c) => ENEMIES[c.species].dex)), ENEMIES.drednaw.dex, ENEMIES.zapdos.dex])]

/**
 * Sends this player's `versus_end` once per match (`arena/report.ts`): at its
 * end, or left before (`left`: how; a match that ended reports `end` whatever it says).
 */
const reportVersus = (c: CoopRun, left: VersusLeave, beacon = false) => {
  const g = c.runner.game
  const v = c.versus
  if (!v || v.reported) return
  const data = versusReport(g, c.runner.slot, v.kind, v.local, left)
  if (!data) return
  v.reported = true
  dropHeldVersus()
  const result = arenaResult(g)
  // Against bots: practice, kept on the device (guests too) and, signed in, reported (never rated).
  if (v.kind === 'practice' && result) {
    const entry = historyEntry(result, c.runner.slot, Date.now(), 'practice')
    if (entry) keepArenaMatch(entry)
    if (arenaSignedIn()) void postPractice(result, c.runner.slot)
  }
  // Ranked: the relay reports the match, and the API rates it a moment later; the end screen waits for its RP.
  // Before season 1 a Ranqueada is stored unrated: no RP to wait for (the end screen says it's the pre-season).
  if (v.kind === 'ranked' && result && !preseason()) v.rp ??= awaitRpChange(Date.now())
  track('versus_end', data, { beacon })
}

/** Where a running match's report waits on the device, for a page that goes away without a word (`gone`, sent on the next load). */
const VERSUS_HELD = 'ps:versusHeld'
/** How often the held report is written again while a match runs (ms). */
const HOLD_MS = 5000
/** When the held report was last written (performance.now() ms). */
let heldAt = -Infinity

/** Holds the running match's report as it stands now (`VERSUS_HELD`); nothing once it went out. */
const holdVersus = (c: CoopRun) => {
  heldAt = performance.now()
  const v = c.versus
  const data = v && !v.reported ? versusReport(c.runner.game, c.runner.slot, v.kind, v.local, 'gone') : null
  if (data?.outcome !== 'gone') return
  try {
    localStorage.setItem(VERSUS_HELD, JSON.stringify({ at: Date.now(), data } satisfies HeldVersus))
  } catch {}
}

const dropHeldVersus = () => {
  try {
    localStorage.removeItem(VERSUS_HELD)
  } catch {}
}

/** The last page went away mid-match without a word: its held report goes out now, dated when it was last written. */
const sendHeldVersus = () => {
  let held: HeldVersus | null = null
  try {
    held = parseHeldVersus(JSON.parse(localStorage.getItem(VERSUS_HELD) ?? 'null'))
  } catch {}
  dropHeldVersus()
  if (held) track('versus_end', held.data, { at: new Date(held.at) })
}

/* ---------------- Loop ---------------- */

let last = performance.now()
/** The simulation's tick accumulator, snapped to the display's cadence (`engine/pacing.ts`). */
const pace = pacer()
/** Watches how the run's frames hold up and turns lean drawing on and off (`render/quality.ts`). */
const governor = createGovernor((navigator as Navigator & { deviceMemory?: number }).deviceMemory)
/** `ps.quality()` pins the governor's choice for screenshots and tests. */
let qualityPin: 'auto' | 'lean' | 'full' = 'auto'
/** Lean drawing as the governor says, always in safe mode (`safeMode.ts`), unless `ps.quality` pins it. */
const drawsLean = () => (qualityPin === 'auto' ? governor.lean || detail.safe > 0 : qualityPin === 'lean')
/** When the last frame that advanced the run was drawn (NaN after one that didn't). */
let lastDrawn = NaN
/** Seconds of menu time not drawn yet: the menus' meadow and screens draw at most about 60 times a second. */
let menuAcc = 0

/**
 * One display frame. It books the next one first: an exception thrown in here
 * still reaches the error report (once, `analytics.ts` dedupes it) but never
 * stops the loop, which would freeze the game for good.
 */
const frame = (now: number) => {
  requestAnimationFrame(frame)
  const started = performance.now()
  recordFrame(frames, now - last, run?.game.phase === 'playing')
  detail.lean = drawsLean()
  const dt = Math.min(0.1, (now - last) / 1000)
  // Co-op's stick and lockstep keep pace with the relay's clock through a long frame (a level-up screen, a GC);
  // the 0.1 s cap is for drawing and solo's steps.
  const realDt = Math.min(1, (now - last) / 1000)
  last = now
  const t = now / 1000
  // Gamepads type the keyboard's codes: menus get confirm/back, a run its special, Mega and lunge, an Arena match its kit.
  input.poll(run?.game.phase !== 'playing' ? 'menu' : run.game.versus ? 'arena' : 'run')
  setActivePad(input.activePad())

  // Co-op keeps its socket and lockstep going behind menus and loading screens too (not once it closed for good).
  const coop = run?.coop ?? null
  if (!coop) {
    const client = activeCoopClient()
    const status = client?.state().status.kind
    if (client && status !== 'idle' && status !== 'closed') client.frame(realDt)
  }
  if (run && coop) coopFrame(run, coop, dt, t, realDt)
  else if (run) {
    const r = run
    const g = r.game
    let steps = 0
    if (g.phase === 'playing' || g.phase === 'evolving') {
      advancePacer(pace, dt, STEP)
      // A level-up or a faint ends the frame's steps: the ones left over would go into the replay as ticks the run never played.
      while (pace.acc >= STEP && (g.phase === 'playing' || g.phase === 'evolving')) {
        // The simulation gets the stick as the replay stores it (`moveCode`), so a re-simulation sees the same run.
        if (specialQueued) recordEvent(r.recorder, ['special'])
        if (megaQueued) recordEvent(r.recorder, ['mega'])
        if (teraQueued) recordEvent(r.recorder, ['tera'])
        if (lungeQueued) recordEvent(r.recorder, ['lunge'])
        step(g, { move: recordStep(r.recorder, view, input.readMove()), special: specialQueued, mega: megaQueued, tera: teraQueued, lunge: lungeQueued }, STEP)
        specialQueued = false
        megaQueued = false
        teraQueued = false
        lungeQueued = false
        pace.acc -= STEP
        steps++
      }
      // A ranked run's replay goes to the API in chunks as it plays; past its victory (endless), its result is kept now and then in case the page dies.
      if (steps > 0 && r.ranked) {
        r.ranked.stream(r.recorder)
        if (g.endless) r.ranked.checkpoint(g.time, () => runResult(g, __GAME_VERSION__), r.recorder.replay)
      }
    } else {
      resetPacer(pace)
      specialQueued = false
      megaQueued = false
      teraQueued = false
      lungeQueued = false
    }
    // A level-up with only the Oran Berry to pick takes it without a screen, recorded like a tap.
    const berries = takeBerryLevelUps(g, (i) => recordEvent(r.recorder, ['offer', i]))
    for (const e of g.events.splice(0)) handleEvent(r, e)
    if (berries > 0) berryToast(g, berries)
    // The map's sign, once the run is under way (past the opening draft).
    if (run === r && g.phase === 'playing') {
      announceMap(ui, r, g)
      if (!r.tutorial) newYearInRun(ui)
    }
    if (run === r) {
      syncOverlay(r)
      r.training?.panel.tick?.(t)
      // Toasts and banners wait out menus, level-ups and evolutions with their clocks stopped; a fight that needs its boss in view (a rift's legend, Hoopa's rings, a Sword's duel) takes them one at a time, off the top.
      focusToasts(ui, g.rush !== null || g.quests.duel?.stage === 'dueling' || g.rift.arena?.domain?.act === 'battle')
      tickToasts(ui, dt, g.phase !== 'playing')
      tickFlashHint(r, g, t, g.phase === 'playing')
      tickManualTip(r, g, g.phase === 'playing')
      // Redraw only when the simulation advanced: halves the work on 120 Hz phones and
      // idles the GPU while a menu is open over a frozen frame (but for `HELD_BACK` and `HELD_KEEP`).
      if (r.companion && steps > 0) stepCompanion(r.companion, localPlayer(g), steps * STEP)
      if (steps > 0 || dirty || now - backAt < HELD_BACK || now - runDrawnAt >= HELD_KEEP) {
        dirty = false
        runDrawnAt = now
        if (g.raid.arena) frameRaid(g, t, localPlayer(g).screen.y)
        if (g.rush) frameRush(g, t, localPlayer(g).screen.y)
        tickArt()
        render(ctx, g, t, { ...settings(), companion: r.companion, shinyCore: shinyCoreOf(r) })
        firstFrameDrawn()
        if (!r.tutorial) firstRunClock(g.time)
        const stick = input.readStick()
        if (stick && g.phase === 'playing') drawJoystick(ctx, stick, cssScale)
        r.hud.update(g)
      }
      // Only frames that moved the run tell how the device keeps up.
      if (steps > 0) {
        observeFrame(governor, performance.now() - started, now - lastDrawn)
        lastDrawn = now
      } else lastDrawn = NaN
    }
  } else {
    // On 90 and 120 Hz screens the menus draw at most about 60 times a second, like a run: half the work behind a menu.
    menuAcc += dt
  }
  const menuFrame = menuAcc >= STEP * 0.6
  // While a run loads (`loadRunSheets`) the meadow holds its last frame: its sheets are gone, and drawing would ask for them again.
  if (!run && menuFrame && !startingRun) {
    const mdt = Math.min(0.1, menuAcc)
    menuAcc = 0
    tickArt()
    // The meadow holds the lobby and its trips; the Noite das Bruxas haunts it and the rest screen's stage.
    scene.haunted = halloweenToday()
    dressMeadow(scene)
    scene.plaza.level = plazaLevel()
    refreshVisitors(performance.now())
    // The Poké Realm draws its town in the meadow's place.
    try {
      if (screen?.scene) screen.scene(ctx, mdt, view.w, view.h)
      else {
        // Every menu keeps the meadow behind it, so leaving the lobby is no jump to another world.
        stepNewYear(mdt, false)
        scene.party = newYearParty()
        stepTitleScene(scene, mdt, view.w, view.h)
        drawTitleScene(ctx, scene, view.w, view.h)
        drawNewYear(ctx, view.w, view.h, scene.time)
        ctx.fillStyle = `rgba(16,24,48,${screen?.dim ?? 0.35})`
        ctx.fillRect(0, 0, view.w, view.h)
      }
    } catch (error) {
      // The menus share the run's canvas: what they leave on it would follow the player into the next run.
      drawThrew(ctx, error)
    }
    // The wild Pokémon the partner greets answer with their cry.
    for (const dex of scene.cries.splice(0)) playCry(cryUrl(dex), 0.3)
    // Menu news (what a quit run completed) shares the run's queue. Banners (Mystery Gifts) wait
    // for the bare title: over the starter select or a dialog they'd cover what the player is reading.
    tickToasts(ui, mdt, false, !ui.querySelector(':scope > .title-home:not(.hidden)') || ui.querySelector(':scope > .screen.dim:not(.hidden)') !== null)
  }
  if (run || menuFrame) screen?.tick?.(t)
  // Natal's video and the Christmas advertisement's play with their own sound.
  playTheme(natalVideoPlaying() || promoVideoLoud() ? null : themeFor(run))
  // Ducked under the pause menu, but at full level while the player tunes the volume.
  duckMusic(run?.game.phase === 'paused' && !isSettingsOpen())
}

/* ---------------- Idle warm-up ---------------- */

/** Frame slack (ms) a warm-up step waits for, so it fits before the next frame. */
const IDLE_SLACK = 6
const hasIdle = 'requestIdleCallback' in window

/**
 * Sculpts terrain sprites (`warmScenery`) and makes the level-up icons (`warmIcon`)
 * in the browser's idle time, as many as the frame's slack allows, so neither
 * stalls a frame the first time it shows. Once all are made it checks again
 * every second (the player walks into new biomes). Without `requestIdleCallback`
 * (Safari), one per timer.
 */
const pumpWarmUp = (deadline: { didTimeout: boolean; timeRemaining: () => number }) => {
  // Menus and level-ups are calm (an evolution isn't: it plays on the canvas): what no frame waits on yet (other biomes) is built there.
  const calm = !run || (run.game.phase !== 'playing' && run.game.phase !== 'evolving')
  const warm = () => warmScenery(run?.game ?? null, calm, settings().fog) || warmIcon()
  let made = false
  // A build that throws (reported as any error) must not stop the warm-up for the rest of the session.
  try {
    if (deadline.didTimeout) made = warm()
    else while (deadline.timeRemaining() > IDLE_SLACK && warm()) made = true
  } finally {
    scheduleWarmUp(made ? (hasIdle ? 0 : 50) : 1000)
  }
}
const scheduleWarmUp = (ms: number) =>
  setTimeout(() => {
    if (hasIdle) requestIdleCallback(pumpWarmUp, { timeout: 2000 })
    else pumpWarmUp({ didTimeout: true, timeRemaining: () => 0 })
  }, ms)

/* ---------------- Boot ---------------- */

/** A shared profile link (`/?u=handle`): the game opens on that profile, and closing it leaves the link. */
const showSharedProfile = (handle: string) => {
  setScreen(
    profileScreen(ui, input, handle, () => {
      history.replaceState(null, '', location.pathname)
      showTitle()
    }),
  )
}

/** `?ideias`, the idea board's own link (to share on social media): it opens over the lobby, and closing it lands there. */
const IDEAS_PARAM = 'ideias'
/** `?loja`, the Kecleon's shop's own link: the lobby opens at the plaza, Kecleon says hello and the shop opens. */
const SHOP_PARAM = 'loja'
/** `?boutique`, Leavanny's Boutique's own link: the lobby opens on the plaza's north-west with the Boutique open on Loja (`?boutique=skins`: on Skins). */
const BOUTIQUE_PARAM = 'boutique'

const showIdeasLink = () =>
  setScreen(
    suggestionsScreen(ui, input, () => {
      history.replaceState(null, '', location.pathname)
      showTitle({ focus: 'ideas' })
    }),
  )

/** `?votar` (`?votar=diamante`): the Hall da Fama opens on that poll over the lobby, for the Discord's and Patreon's posts to link. */
const showPollLink = (poll: PollKind) => {
  history.replaceState(null, '', location.pathname)
  setScreen(supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: () => showTitle({ focus: 'hall' }) }, { poll }))
}

/** Back from Patreon (`?patreon=linked|failed`): the Hall da Fama opens over the lobby and says how the link went. */
const showPatreonReturn = (linked: boolean) => {
  history.replaceState(null, '', location.pathname)
  setScreen(supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: () => showTitle({ focus: 'hall' }) }))
  later(() => toast(ui, linked ? t().supporters.patreon.linked : t().supporters.patreon.failed, 5000))
}

/**
 * Right after the first sign in on a device (no handle yet), the title gives
 * way to the profile editor, so the player picks how they show up on the ranking.
 * Only from the lobby itself: a sign in from a screen over it (the Boutique,
 * the Trainer Card, the sign-in choice still closing) lets the player finish
 * there, and the editor waits for the lobby to show again (`showTitle`).
 */
let profileAsked = false

const askProfile = () => {
  const s = accountState()
  const home = screen?.el.classList.contains('title-home') && !screen.el.classList.contains('visiting') && !screen.el.classList.contains('hidden')
  if (profileAsked || s.kind !== 'signedIn' || s.handle !== null || run || asking || !home) return
  profileAsked = true
  setScreen(profileEditor(ui, input, () => showTitle()))
}

const promptProfile = () => onAccountChange(askProfile)

/** Set when a newer build is live and a run held off the reload: the next trip to the lobby, or the next run, reloads. */
let reloadForDeploy = false

/** Whether the site now serves another build: the page's HTML, fetched fresh, misses one of this page's scripts. False offline. */
const newerBuild = async () => {
  const scripts = [...document.querySelectorAll<HTMLScriptElement>('script[type="module"][src]')].map((s) => new URL(s.src).pathname)
  const html = await fetch(location.pathname, { cache: 'no-store' }).then((r) => (r.ok ? r.text() : null), () => null)
  return html !== null && scripts.some((path) => !html.includes(path))
}

/**
 * In a co-op room, in or out of its run (its lobby, the partner select, a
 * reconnect): the room is pinned to this build, so a reload would only drop
 * the seat and come back on a build the room refuses (`buildAdvice`).
 */
const inCoopRoom = () => {
  const status = coopClient()?.state().status.kind
  return status === 'room' || status === 'playing' || status === 'connecting'
}

/** How often a page may ask the site for its HTML (`newerBuild`): a chunk that fails on every frame (an ad blocker's, say) once asked 60 times a second, each a billed request. */
const BUILD_CHECK_MS = 60_000
let lastBuildCheck = -Infinity

/** Reloads into a newer build when one is live: right away in the menus (the save is local), or once the run is over (a co-op room: once the player leaves it). At most once per `BUILD_CHECK_MS`. */
const loadNewerBuild = () => {
  const now = performance.now()
  if (now - lastBuildCheck < BUILD_CHECK_MS) return
  lastBuildCheck = now
  void newerBuild().then((newer) => {
    if (!newer) return
    if (run || inCoopRoom()) reloadForDeploy = true
    else location.reload()
  })
}

/**
 * Each deploy renames the chunks loaded on demand (Novidades, Clerk) and drops
 * the old ones, so a game opened before it can't load them anymore: when a
 * chunk fails, load the newer build. Same when the API plays newer rules than
 * this build (a ticket says so, or a result came back `outdated`): every
 * ranked run this build plays would be refused.
 */
const watchDeploys = () => {
  addEventListener('vite:preloadError', loadNewerBuild)
  onRulesBehind(loadNewerBuild)
}

/**
 * Counts a run the page died in, once, whether or not the player reports it: rare enough for an event of its own.
 * Waits for the device's Client Hints (2 s at most), which this boot asks for the same phone.
 */
const reportCrash = async (c: BugCrash, crumb: Crumb | null, safeLevel: SafeLevel) => {
  const device = await deviceInfo()
  track('run_crash', {
    version: c.version,
    sameVersion: c.version === __GAME_VERSION__,
    at: c.at,
    partner: c.run?.partner ?? null,
    phase: c.run?.phase ?? null,
    minute: c.run ? Math.floor(c.run.time / 60) : null,
    seconds: c.run?.time ?? null,
    played: c.run?.played || null,
    enemies: c.run?.enemies ?? null,
    projectiles: c.run?.projectiles ?? null,
    wave: c.run?.wave || null,
    boss: c.run?.boss || null,
    place: c.run?.place || null,
    act: c.run?.act || null,
    biome: c.run?.biome || null,
    up: c.trail?.up ?? null,
    gap: c.trail?.gap ?? null,
    entry: c.trail?.entry || null,
    sameTab: c.trail?.sameTab ?? null,
    discarded: c.trail?.discarded ?? null,
    moment: crumb?.moment ?? null,
    momentAt: crumb?.momentAt ?? null,
    launch: crumb?.launch ?? null,
    heapMb: c.heapMb,
    liveCanvasMb: crumb?.canvasMb ?? null,
    peakLiveCanvasMb: crumb?.peakCanvasMb ?? null,
    liveCanvases: crumb?.canvases ?? null,
    sheetMb: crumb?.sheetMb ?? null,
    peakSheetMb: crumb?.peakSheetMb ?? null,
    sheets: crumb?.sheets ?? null,
    quality: crumb?.quality ?? null,
    frameMs: c.perf?.frameMs ?? null,
    deviceMemory: deviceMemory(),
    ...device,
    error: c.error?.message ?? null,
    safeMode: safeLevel > 0,
    safeLevel,
  })
}

/**
 * Counts a run whose page went away while the player was elsewhere (`takeCrash`'s `away`): an app
 * swiped away in Recents, a tab the phone closed in the background. Not a crash.
 */
const reportClosed = async (c: BugCrash, away: NonNullable<Away>) => {
  const device = await deviceInfo()
  track('run_closed', {
    version: c.version,
    away,
    partner: c.run?.partner ?? null,
    phase: c.run?.phase ?? null,
    minute: c.run ? Math.floor(c.run.time / 60) : null,
    seconds: c.run?.time ?? null,
    deviceMemory: deviceMemory(),
    ...device,
  })
}

/** The game closed mid-run last time (`takeCrash`): the title asks, once, whether to report it. A page the player had left isn't a crash. */
const askAboutCrash = async () => {
  const found = await takeCrash()
  if (!found) return
  if (found.away) return void reportClosed(found.crash, found.away)
  const { crash, crumb } = found
  // The safe mode level the run that died played at, then up a level from here (`safeMode.ts`).
  void reportCrash(crash, crumb, safeModeLevel())
  noteCrash()
  if (!bugReportsEnabled || !screen?.el.classList.contains('title-home')) return
  crashPrompt(screen.el, () => setScreen(bugReportForm(ui, input, () => showTitle(), crash)))
}

const boot = () => {
  loadSafeMode()
  startAnalytics(errorContext)
  // A new device's first visit: where it gets to, sent as one event (`firstSession.ts`).
  const firstVisit = startFirstSession(loadSave().achievements.lifetime.runs)
  // The onboarding's A/B arm (`firstTime.ts`), drawn once on a guest's first visit by the same rules.
  enrolDevice(firstVisit && firstRun(), accountUserId() !== null)
  sendHeldVersus()
  watchDeploys()
  // Events and errors tie to the account on this device, known from its link before Clerk loads.
  const identifyAccount = () => identify(accountUserId(), accountHandle())
  identifyAccount()
  onAccountChange(identifyAccount)
  document.documentElement.lang = LOCALES[locale()].tag
  // Someone's link (`?ref=`, a profile): remember who brought this device, before anything reads the URL.
  captureRef()
  const shared = rankingEnabled ? parseHandle(new URLSearchParams(location.search).get(PROFILE_PARAM)) : null
  const checkoutRef = takeCheckoutReturn()
  const freshPage = takeFreshPage()
  const poll = accountsEnabled ? linkedPoll() : null
  // Where a sign in that left for a provider began: read on every load, so one given up doesn't land later.
  const signInPlace = takeSignInPlace()
  if (shared) showSharedProfile(shared)
  else if (rankingEnabled && new URLSearchParams(location.search).has(IDEAS_PARAM)) showIdeasLink()
  else if (new URLSearchParams(location.search).has(SHOP_PARAM)) showTitle({ shop: 'shop', instant: true })
  else if (new URLSearchParams(location.search).has(BOUTIQUE_PARAM)) showBoutique(new URLSearchParams(location.search).get(BOUTIQUE_PARAM) === 'skins' ? 'skins' : 'shop')
  else if (realmUrl() && new URLSearchParams(location.search).has(REALM_PARAM)) {
    const where = new URLSearchParams(location.search).get(REALM_PARAM)
    // Back from signing in on the chalet's invite (`?realm=chalet`): straight to the chalet.
    if (where === 'chalet' && backFromSignIn()) chaletStep('account')
    enterRealm(isCityId(where) ? where : null, isTownRoomId(where) ? where : LANDING)
  } else if (patreonReturn()) showPatreonReturn(patreonReturn() === 'linked')
  // Back from a gem pack's checkout (`?gems=<ref>`): the Boutique's Loja, waiting for that pack (or, given up, offering it again).
  else if (checkoutRef !== null) showBoutique('shop', undefined, checkoutRef)
  else if (poll) showPollLink(poll)
  // Back from signing in: where it began (the Boutique, the Trainer Card…).
  else if (signInPlace && backFromSignIn()) reopenAfterSignIn(signInPlace)
  // Back from signing in, the player already pressed start before leaving: straight to the menu (and back from a run's fresh page, `reloadFresh`).
  else showTitle({ intro: !backFromSignIn() && !freshPage })
  void askAboutCrash()
  requestAnimationFrame(frame)
  scheduleWarmUp(1000)
  // The menus' sheets stream in one at a time, so the title stays responsive; from then on the stream follows the run.
  syncSprites()
  setInterval(syncSprites, SPRITE_SYNC)
  promptProfile()
  // The account's supporter tier, asked once signed in, so the companion and the badges follow a pledge that changed.
  watchSupporterStatus()
  // Coming back to the game syncs again, but not mid-run: a run syncs when it ends.
  startAccount(() => run === null)
  // A tab a portal's frame opened to sign in: the frame's progress lands here first, then the sign in it asked for (`handoff.ts`).
  // Signed in by email there, the tab lands where the sign in began in the frame (the URL brought it, `signInPlace.ts`).
  const signedInHere = () => {
    const place = takeSignInPlace()
    return place ? reopenAfterSignIn(place) : showTitle()
  }
  void takeHandoff(stageSyncedSave).then((way) => (way === 'email' ? setScreen(emailGate(ui, input, { play: signedInHere, back: () => showTitle() })) : way && signIn(way)))
  // A Google sign in held back inside an app's browser (`signIn`): the hint says why and how to leave it. One moved out of a portal's frame: where it went, or the way there when the browser blocked the tab.
  onOnboarding((step, link) => {
    const app = hostApp()
    if (step === 'inAppSignInHeld' && app) showInAppHint(ui, app, true)
    if (step === 'framedSignIn') toast(ui, t().onboarding.framedSignIn, 7000, 'framedSignIn')
    if (step === 'framedSignIn') hideSiteLink()
    if (step === 'framedLeft' && link) showSiteLink(ui, link)
  })
  // The Festival da Praça's pot, in the background (its gifts join the gift box).
  startFestival()
  // The Meta da comunidade's candies, in the background: reaching the goal opens Mega Darkrai.
  startCandyGoal()
  startPresentGoal()
  // A co-op link (`?sala=K7QF2`, maybe `&ref=` who sent it): join that room and show it (signed in first:
  // `enterCoop`); in a run, by snapshot, on the same seat after a reload. Or back from signing in to play co-op.
  const back = takeCoopReturn()
  const room = linkedRoom()
  const dest = room ? { room, invitedBy: parseHandle(new URLSearchParams(location.search).get(REF_PARAM)) } : back
  if (dest && !coopUrl()) {
    linkRoom(null)
    later(() => toast(ui, t().coop.off, 5000, 'coopOff'))
  } else if (dest) enterCoop(dest)
  onAccountChange(() => syncPresence())
  onPresence((v) => offerInvites(v.invites))
  // Results that didn't reach the ranking last time (offline) go now, once the account is back.
  if (accountState().kind === 'signedIn') setTimeout(() => void flushRuns(), 5000)
}

// The UI's faces load now, and its text waits for them (briefly), so it never shows in the fallback and swaps.
holdTextForFonts()
detectKeyLayout()
// Nothing reads `t()` until the shown language has landed (see `src/i18n`). Its chunk failing once left the page dark for good
// (Simplified Chinese's OpenCC chunk on a phone's network): the language falls back, a slow boot says so, and one that can't
// boot says that, each with a Reload button.
const bootSlow = setTimeout(() => showBootNotice(ui, 'slow'), BOOT_SLOW_MS)
void loadShownLocale().then(
  () => {
    clearTimeout(bootSlow)
    clearBootNotice(ui)
    try {
      boot()
    } catch (e) {
      showBootNotice(ui, 'failed')
      throw e
    }
  },
  (e: unknown) => {
    clearTimeout(bootSlow)
    showBootNotice(ui, 'failed')
    throw e
  },
)

/** Dev: places a map event `dx`, `dy` px from the player, e.g. `ps.event('chest')`. */
const devEvent = (kind: MapEventKind, dx = 70, dy = 0) => {
  if (!run || !MAP_EVENT_KINDS.includes(kind)) return `Kinds: ${MAP_EVENT_KINDS.join(', ')}`
  const p = localPlayer(run.game)
  return spawnMapEvent(run.game, kind, Math.round(p.x + dx), Math.round(p.y + dy))
}

/** Dev: starts a field mission of `kind` about `dx` px to the right of the player, e.g. `ps.field('defense')`. */
const devField = (kind: FieldMissionKind = 'defense', dx = 120) => {
  if (!run || !FIELD_MISSION_KINDS.includes(kind)) return `Kinds: ${FIELD_MISSION_KINDS.join(', ')}`
  const p = localPlayer(run.game)
  return spawnMapEvent(run.game, kind, Math.round(p.x + dx), Math.round(p.y))
}

// Dev-only handle for poking at the running game from the console.
/** Dev: spawns `count` of an enemy in a small arc ahead of the player (staging trait screenshots); `shiny` makes them shiny elites. */
const devSpawn = (kind: EnemyId, count = 1, shiny = false) => {
  const g = run?.game
  if (!g) return
  const p = localPlayer(g)
  const base = Math.atan2(p.facing.y, p.facing.x)
  for (let i = 0; i < count; i++) {
    const a = base + (i - (count - 1) / 2) * 0.35
    const e = spawnEnemy(g, kind, p.x + Math.cos(a) * 90, p.y + Math.sin(a) * 90)
    if (shiny) {
      void preloadShinies([ENEMIES[kind].dex])
      makeShiny(g, e)
    }
  }
}

/** Dev: an Alpha 120 px ahead (`ps.alpha('golem')`; the stage's own pick without an argument). */
const devAlpha = (kind?: EnemyId) => {
  const g = run?.game
  if (!g) return 'ps: start a run first'
  const id = kind ?? pickAlpha(g.rng, g.roster.stages[stageIndexAt(g.time)] ?? [])
  if (!id) return 'ps: no species for an Alpha in this stage'
  const p = localPlayer(g)
  return spawnAlpha(g, id, p.x + p.facing.x * 120, p.y + p.facing.y * 120)
}

/**
 * Dev: stages the run's Mega Evolution. `now` (default) jumps to the final stage with
 * the stone of `mega` (the line's first Mega by default) and presses the Mega button;
 * `ready` stops before the press; `stone` drops the line's stones 40 px to the right
 * instead, as a rift would.
 */
const devMega = (mode: 'now' | 'ready' | 'stone' = 'now', mega?: MegaId) => {
  const g = run?.game
  const ids = g ? megasOf(localPlayer(g).starter) : []
  if (!g || !ids[0]) return `Start a run with a Mega line: ${MEGA_LINES.join(', ')}`
  const p = localPlayer(g)
  if (mode === 'stone') return dropMegaStones(g, p.x + 40, p.y)
  if (mega && !ids.includes(mega)) return `${PLAYABLE[localPlayer(g).starter].name}'s Megas: ${ids.join(', ')}`
  const pick = mega ?? ids[0]
  // A branch's Mega (Gallade's) needs its branch.
  localPlayer(g).branch = MEGA_BRANCH[pick] ?? localPlayer(g).branch
  // A path form's Mega (Zygarde's) needs that form, opened and worn.
  const def: MegaDef = MEGAS[pick]
  if (def.from && p.legend) p.legend = { ...p.legend, forms: [...new Set([...p.legend.forms, def.from])], awakened: Math.max(p.legend.awakened, PATH_FORMS[def.from].at) }
  p.stage = PLAYABLE[localPlayer(g).starter].line.length - 1
  p.radius = Math.max(6, Math.round(bodyOf(playerDex(g)).bodyW * 0.3))
  recomputeStats(g)
  localPlayer(g).mega.stone = null
  grantStone(g, pick)
  localPlayer(g).mega.charge = 0
  if (mode === 'now') queueMega()
}

/**
 * Dev: Terastal and the Tera Raids (`game/tera.ts`, `game/teraRaid.ts`). `ps.tera('lab')` opens the art gallery
 * (every crown, a few Pokémon in crystal); `ps.tera('water')` sets the run's Tera type and fills the orb,
 * `ps.tera('now', 'fire')` Terastallizes at once, `ps.tera('shards')` drops a boss's choice of shards 40 px to the right,
 * `ps.tera('orb', 0.9)` sets the orb. `ps.tera('raid')` opens a den next to you with the day's raid
 * (`ps.tera('raid', 'raidGarchomp', 'ice', 6)` any), `ps.tera('enter')` steps straight in, `ps.tera('shield')` breaks
 * the shield, `ps.tera('day', '2026-11-15')` prints a day's raid.
 */
const devTera = async (cmd?: string, a?: unknown, b?: unknown, c?: unknown) => {
  const { devTera: run_ } = await import('./teraDev')
  return run_(run?.game, () => (teraQueued = true), cmd, a, b, c)
}

/**
 * Dev: the evolution picks. `ps.evolve()` levels up to the next evolution, asking
 * where a branching one goes; `ps.evolve('vaporeon')` takes that branch straight away.
 */
const devEvolve = (branch?: BranchId) => {
  const g = run?.game
  if (!g || g.phase !== 'playing') return 'Start a run (and close menus) first'
  const stage = formAt(localPlayer(g).starter, localPlayer(g).branch, localPlayer(g).stage)
  if (stage.evolveAt === undefined) return 'Already at the final stage'
  if (branch) localPlayer(g).branch = branch
  localPlayer(g).level = Math.max(localPlayer(g).level, stage.evolveAt)
  localPlayer(g).xp = 0
  localPlayer(g).xpNext = xpFor(localPlayer(g).level)
  advancePhase(g)
}

/** Dev: `ps.ability()` opens the ability pick now; `ps.ability('blaze')` takes that one. */
const devAbility = (id?: AbilityId) => {
  const g = run?.game
  if (!g) return
  if (!id) return offerAbilities(g)
  grantAbility(g, id)
  recomputeStats(g)
  return localPlayer(g).ability
}

/** Dev: eggs and hatching, to stage the incubator and the hatching scene. */
const devEggs = {
  /** Puts an egg in the incubator (a full one pays its ₽), like a mission reward. */
  egg: (tier: EggTier = 'common') => {
    const { save } = grantEgg(loadSave(), tier)
    writeSave(save)
    return save.eggs
  },
  /** Walks every incubating egg `steps` (all the way by default). */
  walk: (steps = 99999) => {
    const { save } = depositEggs(loadSave(), steps, [])
    writeSave(save)
    return save.eggs
  },
  /** Hatches every ready egg now, or plays the scene for `id` (unlocking it), held at `holdAt` seconds if given. */
  hatch: (id?: HatchlingId, shiny = false, holdAt?: number) => {
    if (!id) return afterRun(() => showMenu())
    const save = loadSave()
    writeSave({ ...save, hatched: { ...save.hatched, [id]: { shiny } } })
    endRun()
    showHatch({ id, tier: HATCHLINGS[id].egg, shiny, duplicate: false, refund: 0, guaranteed: false }, () => showMenu(id), holdAt)
  },
  incubator: () => showIncubator(() => showMenu()),
  /** Sets the egg pity of a kind of egg, one short of the guarantee by default (at `EGGS.pity`, its next hatch is a new family). */
  pity: (tier: EggTier = 'common', n = EGGS.pity - 1) => {
    const save = loadSave()
    const eggPity = { ...save.eggPity, [tier]: n }
    writeSave({ ...save, eggPity })
    return eggPity
  },
  /** Sets the finales since a mythical last fell (one short of the guarantee by default), for the next run. */
  mythicalPity: (dry = MYTHICAL_PITY.sure - 1) => {
    const save = loadSave()
    writeSave({ ...save, mythicalPity: { finales: save.mythicalPity.beaten + dry, beaten: save.mythicalPity.beaten } })
    return mythicalHunt(loadSave()) ?? 'every mythical captured: the plain odds'
  },
  /** Unlocks the shiny of a Pokémon (every one without an argument), as if its 1/64 roll hit. */
  unlockShiny: (id?: PlayableId) => {
    const save = loadSave()
    const ids = id ? [id] : (Object.keys(PLAYABLE) as PlayableId[])
    writeSave({ ...save, shinyStarters: ids.reduce(unlockShinyStarter, save.shinyStarters) })
  },
  /** Unlocks a family (every family without an argument). */
  unlockFamily: (id?: HatchlingId, shiny = false) => {
    const save = loadSave()
    const ids = id ? [id] : HATCHLING_IDS
    writeSave({ ...save, hatched: { ...save.hatched, ...Object.fromEntries(ids.map((i) => [i, { shiny }])) } })
  },
  save: loadSave,
}

/** Dev: Mystery Gifts and invites, to stage the lobby's gift box, the Ambassador's rewards and the title's invite banner. */
const devGifts = {
  /**
   * Puts a Mystery Gift in the lobby's gift box as if a sync listed it: `ps.gift('egg', 'friend')`, `ps.gift('coins', '500')`,
   * `ps.gift('title')`, `ps.gift('style', 'ambassador')` (a frame), `ps.gift('shinyHatch', 'munchlax')`,
   * `ps.gift('ribbon', 'gold')` (yesterday's challenge, #12 of 340), `ps.gift('shinyPick')` (a shiny of one's choice),
   * `ps.gift('companion', 'pumpkaboo')` (a gift-only companion), `ps.gift('bag', 'lure')` (3 of a Bag item), `ps.gift('legend', 'cresselia')` (a festival legend; `'zygarde*'` a legend's shiny),
   * `ps.gift('reshadow', 'mewtwo')` (the Game Corner's Shadow Serum: a Purified Pokémon back to Shadow),
   * `ps.gift('bundle')` (what New Year's present brings, `game/newYearGift.ts`; the present itself waits under `ps.date('2027-01-03')`),
   * `ps.gift('cosmetic', 'elfHat')` (a gem shop look as a present; faking the gems, `ps.gems('fake')`, it joins the wardrobe as it opens).
   * `why`: an inviter's handle (welcome), a count of friends brought, or a legend path (`ps.gift('legend', 'solgaleo', 'cosmog')`: Cosmog's evolution scene as it opens).
   */
  gift: (kind: GiftKind = 'egg', arg?: string, why?: string | number) => {
    const raw = { egg: { tier: arg ?? 'friend' }, coins: { amount: Number(arg ?? 500) }, title: { title: arg ?? 'ambassador' }, style: { style: { slot: 'frame', id: arg ?? 'ambassador' } }, shinyHatch: { family: arg ?? 'munchlax' }, family: { family: arg ?? 'mimikyu' }, shadow: { family: arg ?? 'ditto' }, reshadow: { id: arg ?? 'mewtwo' }, ribbon: { ribbon: { day: previousDay(brasiliaDay(today())), tier: arg ?? 'gold', rank: 12, total: 340 } }, shinyPick: {}, companion: { id: arg ?? 'pumpkaboo' }, bag: { item: arg ?? 'lure', count: 3 }, legend: { legend: arg?.replace(/\*$/, '') ?? 'cresselia', ...(arg?.endsWith('*') && { shiny: true }) }, evoItem: { item: arg ?? 'fireStone' }, cosmetic: { id: arg ?? 'elfHat' }, quick: { count: Number(arg ?? 2) }, cap: {}, bundle: { items: NEW_YEAR_GIFT.content.items } }[kind]
    const content = parseGiftContent({ kind, ...raw })
    if (!content) return 'Kinds: egg (tier), coins (amount), title, style (frame id), shinyHatch (family), ribbon (tier), shinyPick, companion (id), bag (item, 3 of it), legend (id)'
    const path = PATH_IDS.find((id) => id === why)
    const reason: GiftReason | null = typeof why === 'number' ? { kind: 'friends', count: why } : path ? { kind: 'path', path } : why ? { kind: 'welcome', from: why } : null
    return stageGifts([{ id: `dev-${Date.now()}`, content, reason }])
  },
  /** Puts one invite milestone's gifts in the gift box as the API sends them (`FRIEND_MILESTONES`): `ps.friendGifts(10)` the shiny Dratini, the Friendship Legend title and background. */
  friendGifts: (friends: FriendMilestone['friends'] = 10) => {
    const milestone = FRIEND_MILESTONES.find((m) => m.friends === friends)
    if (!milestone) return `Milestones: ${FRIEND_MILESTONES.map((m) => m.friends).join(', ')}`
    return stageGifts(milestone.gifts.map((content, i) => ({ id: `dev-friends-${friends}-${i}-${Date.now()}`, content, reason: { kind: 'friends', count: friends } })))
  },
  /** Puts the thank-you for joining the Discord (`DISCORD_GIFT`) in the gift box, as if linking brought it. */
  discordGift: () => stageGifts([{ id: `dev-discord-${Date.now()}`, content: DISCORD_GIFT, reason: { kind: 'discord' } }]),
  /**
   * Puts a supporter's thank-you in the gift box as Mystery Gifts in one sync, as if the account reached `tier`:
   * `supporter` brings the title, the frame and a shiny ticket; `gold` every tier up to gold (a first Gold pledge);
   * `diamond` the same, Diamond having no gift of its own. It also stands the device at `tier` as if the API said so
   * (`knownTier`: the badge, the companion, Diamond's legends and poll), until the API next answers. `og` makes it an
   * OG Supporter too: the OG plate beside the heart (`knownOg`) and the OG title's gift (`OG_GIFT`).
   */
  supporter: (tier: SupporterTier = 'supporter', og = false) => {
    stageSupporterStatus(tier, og)
    return stageGifts([
      ...SUPPORTER_TIERS.slice(0, SUPPORTER_TIERS.indexOf(tier) + 1).flatMap((t) =>
        TIER_GIFTS[t].map((content, i) => ({ id: `dev-support-${t}-${i}-${Date.now()}`, content, reason: { kind: 'support', tier: t } as const })),
      ),
      ...(og ? [{ id: `dev-og-${Date.now()}`, content: OG_GIFT.content, reason: { kind: 'og' } as const }] : []),
    ])
  },
  /** Takes `id` along as the companion (`shiny` if owned so; a gift-only one like `pumpkaboo` must be owned); no argument walks alone. Shows from the next run. */
  companion: (id?: CompanionId, shiny = false) => updateSave((s) => ({ ...s, companion: id ? { id, shiny } : null })),
  /** Natal 2026's thank-you to the supporters (`devSnow` in `ui/natalSupport.ts`): Snom's gift, `'seal'`, `'board'`. */
  snow: devSnow({
    gifts: (gifts) => stageGifts(gifts),
    ranking: () => (endRun(), setScreen(rankingScreen(ui, input, () => showTitle({ focus: 'ranking' }), { difficulty: 'normal', mode: 'standard', period: 'week' }))),
    hall: () => (endRun(), setScreen(supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: () => showTitle({ focus: 'hall' }) }))),
  }),
  /** Lands as a guest invited by `handle` (shown as `name`): the title shows the invite banner. */
  invite: (handle = 'ash', name = 'Ash') => {
    stageInvite(handle, name)
    if (screen?.el.classList.contains('title-home')) showTitle()
  },
}

/**
 * Dev: the Desafio do dia. `ps.challenge()` opens its screen, `'play'` starts
 * today's run, `'done'` marks this device's attempt as made (`time` seconds),
 * `'reset'` forgets it. Returns today's challenge.
 */
const devChallenge = (mode?: 'play' | 'done' | 'reset', time = 754) => {
  const c = challengeToday()
  if (mode === 'play') void replayChallenge()
  else if (mode === 'done') saveAttempt({ day: c.day, time })
  else if (mode === 'reset') saveAttempt(null)
  if (mode !== 'play' && !run) showChallenge()
  return c
}

/**
 * Dev: the lobby's Hall card without the API. `ps.hall('fake', 128, 'Marina')`
 * stages a wall of that many supporters with that name newest, `'pending'`
 * one that never answers, `'fail'` an API that can't be reached and `'off'`
 * the API again; the lobby rebuilds with it.
 */
const devHall = (cmd?: 'fake' | 'pending' | 'fail' | 'off', count = 128, newest = 'Marina') => {
  if (!cmd) return "ps.hall('fake', count?, newestName?) · ('pending') · ('fail') · ('off')"
  const tiers = ['diamond', 'gold', 'supporter', 'supporter'] as const
  const entries = PLAYABLE_IDS.slice(0, Math.min(count, 12)).map((id, i, ids) => ({ handle: `fan${i}`, name: i === ids.length - 1 ? newest : `Fan ${i + 1}`, tier: tiers[i % tiers.length]!, since: new Date(Date.UTC(2026, 9, i + 1)).toISOString(), og: i === 0, title: null, pokemon: { id, shiny: i % 5 === 0 } }))
  fakeWall(cmd === 'off' ? null : cmd === 'fake' ? Promise.resolve({ entries, hidden: { supporter: Math.max(0, count - entries.length), gold: 0, diamond: 0 } }) : cmd === 'fail' ? Promise.resolve(null) : new Promise(() => {}))
  if (screen?.el.classList.contains('title-home')) showTitle()
  return `Hall: ${cmd}`
}

/**
 * Dev: the co-op boards. `ps.coopBoard('fake')` makes their reads answer
 * made-up teams (`coopBoardFakes.ts`), `'off'` asks the API again;
 * `ps.coopBoard('open', 3, 'hard')` opens the Ranking's Co-op side at that
 * team size (2 to 4, or `duo`, `trio`, `squad`) and difficulty, `'daily'`
 * its Desafio co-op tab and `'challenge'` the Desafio do dia's Co-op side;
 * `'legend'` (`ps.coopBoard('legend', 2, 'hard')`) opens its Co-op Lendário side.
 */
const devCoopBoard = (cmd?: 'fake' | 'off' | 'open' | 'legend' | 'daily' | 'challenge', size?: number | string, difficulty?: Difficulty) => {
  if (cmd === 'fake' || cmd === 'off') {
    fakeCoopBoards(cmd === 'fake')
    return cmd === 'fake' ? 'Co-op boards: fake teams' : 'Co-op boards: the API again'
  }
  const teams = parseTeamSize(size) ?? 2
  if (cmd === 'open' || cmd === 'legend' || cmd === 'daily') {
    endRun()
    setScreen(rankingScreen(ui, input, () => showTitle({ focus: 'ranking' }), { difficulty: difficulty ?? 'normal', challenge: cmd === 'daily', coop: { size: teams, legend: cmd === 'legend' } }))
    return `Co-op boards: ${cmd === 'daily' ? 'Desafio co-op' : difficulty ?? 'normal'}, ${teams} players${coopBoardsFaked() ? ' (fake)' : ''}`
  }
  if (cmd === 'challenge') {
    showChallenge('coop')
    return dailyCoopChallenge(brasiliaDay(new Date()))
  }
  return "ps.coopBoard('fake' | 'off') · ('open' | 'legend', size?, difficulty?) · ('daily', size?) · ('challenge')"
}

/**
 * Dev: the fastest win boards (Vitória mais rápida, `winBoardFakes.ts`). `ps.winBoard('open', 'hard', 'legend')` makes them answer
 * made-up wins and opens the Ranking there, at that difficulty and side; `'live'` opens them on the API's own; `'off'` asks the API again.
 */
const devWinBoard = (cmd?: 'open' | 'live' | 'off', difficulty: Difficulty = 'normal', mode: RunMode = 'standard') => {
  if (cmd === undefined) return "ps.winBoard('open' | 'live', difficulty?, 'standard' | 'legend') · ('off')"
  fakeWinBoards(cmd === 'open')
  if (cmd === 'off') return 'Win boards: the API again'
  endRun()
  setScreen(rankingScreen(ui, input, () => showTitle({ focus: 'ranking' }), { by: 'win', difficulty, mode }))
  return `Win boards: ${difficulty}, ${mode}${cmd === 'open' ? ' (fake)' : ''}`
}

/**
 * Dev: the Era 1 Hall da Fama (`game/era1.ts`, `ui/era1Hall.ts`). `ps.era1('hall')` makes the Era 1 boards answer made-up ones
 * (`era1Fakes.ts`) and opens the Ranking on its tab: `ps.era1('hall', 'nightmare', 'legend', 12)` a difficulty, a side (`standard`,
 * `legend`, or `duo`, `trio`, `squad` for co-op) and how many are on the board (12 shows a thin board's shorter cut); `('off')` asks the
 * API again. `('gift', 'champion' | 'hall')` puts a tier's gifts in the gift box as the API sends them (`era1Gifts`), and
 * `('wear', 'champion' | 'hall')` owns and wears its title, frame (and the Champion's sky) and opens the Trainer Card (`ps.card()` then
 * shows the share card); `('wear', 'off')` takes them off. Whether Era 1 reads as closed follows the missions' clock (`ps.date`).
 */
const devEra1 = (cmd?: 'hall' | 'off' | 'gift' | 'wear', a?: string, b?: string, field = 240) => {
  const tier: Era1Tier = a === 'hall' ? 'hall' : 'champion'
  if (cmd === 'off') {
    fakeEra1Boards(null)
    return 'Era 1 boards: the API again'
  }
  if (cmd === 'hall') {
    endRun()
    fakeEra1Boards(field)
    const difficulty = isDifficulty(a) ? a : 'normal'
    const size = parseTeamSize(b)
    const mode = isRunMode(b) ? b : 'standard'
    setScreen(rankingScreen(ui, input, () => showTitle({ focus: 'ranking' }), { difficulty, mode, period: 'era1', ...(size ? { coop: { size } } : {}) }))
    return `Era 1 Hall: ${difficulty}, ${size ? `${size} players` : mode}, ${field} on the board (fake)`
  }
  if (cmd === 'gift') {
    const award = { tier, rank: tier === 'champion' ? 1 : 7, board: { side: 'standard', difficulty: 'nightmare' } } as const
    return stageGifts(era1Gifts(award).map((g, i) => ({ id: `dev-era1-${tier}-${i}-${Date.now()}`, content: g.content, reason: g.reason })))
  }
  if (cmd === 'wear') {
    updateSave((save) => {
      if (a === 'off') return { ...save, title: null, style: { ...save.style, equipped: { ...save.style.equipped, frame: 'classic', background: 'night' } } }
      const owned = ERA1_GIFTS[tier].reduce<Save>((s, content, i) => {
        const out = applyGift(s, { id: `dev-era1-wear-${tier}-${i}`, content, reason: null })
        return out.status === 'applied' ? out.save : s
      }, save)
      const frame = tier === 'champion' ? 'era1Champion' : 'era1'
      const style = equipStyle(equipStyle(owned.style, 'frame', frame), 'background', tier === 'champion' ? 'era1Champion' : owned.style.equipped.background)
      return { ...owned, title: tier === 'champion' ? 'era1Champion' : 'era1Legend', style }
    })
    endRun()
    setScreen(
      trainerCardScreen(ui, input, { supporters: (back) => supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: back }, null), locker: () => showTitle(), book: null }, () => showTitle()),
    )
    return a === 'off' ? 'Era 1: off' : `Era 1: wearing the ${tier}'s title and frame`
  }
  return "ps.era1('hall', difficulty?, side?, field?) · ('off') · ('gift', 'champion' | 'hall') · ('wear', 'champion' | 'hall' | 'off')"
}

/**
 * Dev: lands a sync as if another device of the account played today's
 * challenge (`time` seconds, its official attempt) and earned `coins` ₽, so
 * the lobby shows it without a reload. Returns the save.
 */
const devOtherDevice = (coins = 1000, time = 754) => {
  const save = loadSave()
  stageSyncedSave({ ...save, wallet: save.wallet + coins, attempt: { day: challengeToday().day, time } })
  return loadSave()
}

/**
 * Dev: walks the player to the nearest piece of terrain of a kind (`rock`,
 * `tree`, `cliff` (a mountain or a ridge), `tower`, `column`, `menhir` or `lake`; in a cell of `biome` when given), standing `dy` px south of it, e.g. `ps.terrain('cliff')`.
 */
const devTerrain = (g: Game, kind: SolidKind | 'column' | 'menhir' | 'lake' = 'cliff', dy = 70, biome?: BiomeId) => {
  const C = TERRAIN.cell
  const pcx = Math.floor(localPlayer(g).x / C)
  const pcy = Math.floor(localPlayer(g).y / C)
  for (let r = 0; r < 30; r++) {
    for (let cy = pcy - r; cy <= pcy + r; cy++) {
      for (let cx = pcx - r; cx <= pcx + r; cx++) {
        if (Math.max(Math.abs(cx - pcx), Math.abs(cy - pcy)) !== r) continue
        const f = featureAt(g.terrain.seed, cx, cy, g.terrain.archetype)
        if (biome && f?.biome !== biome) continue
        const spot = kind === 'lake' ? f?.lake : f?.solids.find((s) => s.kind === kind)
        if (!spot) continue
        const at = clearSpot(g, { x: spot.x, y: spot.y + dy }, localPlayer(g).radius + 2)
        localPlayer(g).x = at.x
        localPlayer(g).y = at.y
        return f
      }
    }
  }
  return null
}

/** Walks the player to the nearest landmark of a kind (any without one), `dy` px south of its anchor. */
const devLandmark = (g: Game, id?: LandmarkId, dy = 60) => {
  const C = TERRAIN.cell
  const pcx = Math.floor(g.player.x / C)
  const pcy = Math.floor(g.player.y / C)
  for (let r = 0; r < 40; r++) {
    for (let cy = pcy - r; cy <= pcy + r; cy++) {
      for (let cx = pcx - r; cx <= pcx + r; cx++) {
        if (Math.max(Math.abs(cx - pcx), Math.abs(cy - pcy)) !== r) continue
        const lm = featureAt(g.terrain.seed, cx, cy, g.terrain.archetype)?.landmark
        if (!lm || (id && lm.id !== id)) continue
        const at = clearSpot(g, { x: lm.x, y: lm.y + dy }, g.player.radius + 2)
        g.player.x = at.x
        g.player.y = at.y
        return lm
      }
    }
  }
  return null
}

/**
 * Dev: co-op from the console. `ps.coop()` shows the client's state;
 * `ps.coop('create', 2)` makes a room, joins it, adds two bots (same tab,
 * each a full client) and shows the room; `ps.coop('join', 'K7QF2')`, `('bots', n)`, `('ready')`,
 * `('start')` (the host), `('leave')`, `('surrender')` (the tab's bots walk into the horde); `('drop')` cuts the socket as a network
 * failure would, `('fresh')` rejoins as a new tab (the snapshot), `('desync')`
 * nudges this client's state off the team's (the relay heals it), `('pick', id)` another
 * Pokémon for the room, `('url', u)`
 * points at another relay (null: the default), `('relay', home, u)` sets a VPS relay (`sa`: São Paulo, for South American hosts' rooms), `('botRelays', 'cf=u&sa=u')` the relays the next bots reach (a latency lab), `('net')` the connection numbers and the run's `coop_net` so far; `('room')` and
 * `('hub')` open those screens, `('queue')` Encontrar parceiro (`('queue', 'go')` searching at once),
 * `('build')` joins a room made for another build (the "update" refusal) and `('invite', code, name)`
 * stages a friend's invite banner without the API.
 */
const devCoop = async (cmd?: string, arg?: string | number | boolean | null, extra?: string) => {
  const client = coopClient()
  if (!client) return 'ps.coop: no relay (VITE_COOP_URL)'
  watchCoop(client)
  const st = client.state()
  switch (cmd) {
    case undefined:
      return { status: st.status, code: st.code, seat: st.seat, room: st.room, moving: st.moving, rtt: Math.round(st.rtt), tick: st.runner?.next, known: st.runner?.known, bots: botStates() }
    case 'create': {
      const made = await client.create()
      if (!made.ok) return made
      const joined = await joinCoop(made.code, null)
      // ps.coop('create', 3, 'arena'): an Arena room (the bots take seats on Blue); 'arena-quick' a 3v3 one.
      if (joined.ok) client.setSettings({ difficulty: loadSave().difficulty, ...((extra === 'arena' || extra === 'arena-quick') && { mode: 'versus' as const, format: extra === 'arena' ? 'standard' : 'quick' }) })
      if (joined.ok && Number(arg ?? 0) > 0) await addBots(made.code, Number(arg))
      if (joined.ok && !run) showRoom()
      return { ...made, joined }
    }
    case 'room':
      return showRoom()
    case 'hub':
      return showCoopHub(typeof arg === 'string' ? arg : null)
    case 'queue':
      return showCoopQueue(arg === 'go')
    case 'build': {
      // A room reserved for another simulation build: joining it is refused with 'build'.
      const res = await fetch(`${coopUrl()}/rooms`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ v: PROTOCOL, build: 'sim-0000000000000000' }) })
      const body: unknown = await res.json()
      const code = isRecord(body) && typeof body.code === 'string' ? body.code : null
      return code ? joinCoop(code, 'code') : body
    }
    case 'invite': {
      const room = typeof arg === 'string' ? arg : (st.code ?? 'K7QF2')
      const now = Date.now()
      return offerInvites([{ id: `dev-${now}`, from: { handle: 'ash', name: typeof extra === 'string' ? extra : 'Ash' }, room, at: new Date(now).toISOString(), expiresAt: new Date(now + 10 * 60_000).toISOString() }])
    }
    case 'join':
      return joinCoop(String(arg ?? ''), 'code')
    case 'bots':
      // ps.coop('bots', 1, 'minun'): the bots play that Pokémon (Plusle and Minun's link).
      return st.code ? addBots(st.code, Number(arg ?? 1), PLAYABLE_IDS.find((p) => p === extra)) : 'ps.coop: join a room first'
    case 'pick': {
      // Another Pokémon for this room (the lobby picks it in PR 7).
      const id = PLAYABLE_IDS.find((p) => p === arg)
      if (!id) return `ps.coop('pick', id): ${PLAYABLE_IDS.slice(0, 6).join(', ')}…`
      const save = loadSave()
      return client.setLoadout({ ...coopLoadout(), starter: id, shiny: playsShiny(save, id) })
    }
    case 'surrender':
      return surrenderBots()
    case 'say':
      // An Arena match: the tab's bots say a quick chat line (`help` without one) and ping where they stand.
      return botsTalk(isQuickChat(arg) ? arg : 'help', 'danger')
    case 'legend': {
      // ps.coop('legend', true): the room's Modo Lendário, as the host's switch sets it (false: off); the tab's bots follow it.
      const room = st.room
      if (!room) return "ps.coop('legend', on): join a room first"
      const on = arg !== false && arg !== 0 && arg !== 'off'
      const now = parseSettings(room.settings)
      client.setSettings({ difficulty: now.difficulty, ...(on && { legend: true }) })
      return on
    }
    case 'ready':
      return client.setReady(arg !== 0 && arg !== 'no')
    case 'start': {
      // As the room's Start does (`ui/coopRoom.ts`): a run room on one of Natal's days plays today's Christmas run (`ps.natal` moves the day).
      const now = st.room ? parseSettings(st.room.settings) : null
      const christmas = christmasRunToday()
      if (now && now.mode !== 'versus' && (now.christmas ?? null) !== christmas) {
        const { christmas: _other, ...kept } = now
        client.setSettings({ ...kept, ...(christmas && { christmas }) })
      }
      return client.start()
    }
    case 'leave':
      return leaveCoopRun()
    case 'drop':
      return client.drop()
    case 'fresh':
      return client.rejoinFresh()
    case 'desync':
      if (st.runner) st.runner.game.coins += 13
      return st.runner?.next
    case 'url':
      setCoopUrl(typeof arg === 'string' ? arg : null)
      return 'ps.coop: reload to use it'
    case 'relay': {
      // A VPS relay's URL (`relay/node`), by the home its room codes name: ps.coop('relay', 'sa', 'http://localhost:8795').
      const home = VPS_HOMES.find((h) => h === arg)
      if (!home) return `ps.coop('relay', home, url): ${VPS_HOMES.join(', ')}`
      setCoopVpsUrl(home, typeof extra === 'string' ? extra : null)
      return 'ps.coop: reload to use it'
    }
    case 'botRelays':
      // The relays the tab's next bots reach, for a latency lab: ps.coop('botRelays', 'cf=http://127.0.0.1:8883&sa=…'); null: this tab's.
      return setBotRelays(typeof arg === 'string' ? arg : null)
    case 'wall': {
      // Read-only: the nearest solid's foot to this player, and whether the drawn or the confirmed sprite sits in one.
      const c = run?.coop
      if (!c) return null
      const g = c.runner.game
      const me = localPlayer(g)
      const d = c.prediction.drawn
      let best: { x: number; y: number; rx: number; ry: number; d: number } | null = null
      for (const f of featuresNear(g, me.x, me.y, 360)) for (const sol of f.solids) for (const e of sol.foot) {
        const dist = Math.hypot(e.x - me.x, e.y - me.y)
        if (!best || dist < best.d) best = { x: e.x, y: e.y, rx: e.rx, ry: e.ry, d: dist }
      }
      return { me: { x: me.x, y: me.y }, drawn: { ...d }, nearest: best, drawnIn: inSolid(g, d.x, d.y, footOf(me) - 1), confirmedIn: inSolid(g, me.x, me.y, footOf(me) - 1) }
    }
    case 'net': {
      // The connection now, the runner's stats, the run's `coop_net` so far (as it would go out) and the last one built.
      const r = st.runner
      const c = run?.coop
      const summary = c ? coopNetPayload(client, c.runner, c.net, 'left', runPerf()) : null
      return { ...client.connection(), queued: client.queued(), stats: r?.stats, tickMs: r?.tickMs, slot: r?.slot, where: st.where, summary, last: lastCoopNet() }
    }
    default:
      return 'ps.coop(): create, join, bots, surrender, say, pick, ready, start, leave, drop, fresh, desync, url, relay, botRelays, net, wall, room, hub, build, invite'
  }
}

/**
 * Dev: the Arena from the console. `ps.versus()` starts a match against bots
 * (`ps.versus('squirtle')` with that Pokémon, `ps.versus('squirtle', 'quick')`
 * a 3v3, `ps.versus('quick')` with the Arena's pick; the format's map drawn
 * as in a match, or a map forced: `ps.versus('cove')`, `ps.versus('squirtle',
 * 'reef')`, the format following the map's);
 * `ps.versus('time', 125)` sets the running match's clock to 125 s left
 * (the stretch starts at 120 in the 4v4, 60 in the 3v3; the end screen at 0); `ps.versus('energy', 30)` sets the Energy you carry. Both
 * write the match's state directly: only a match against bots takes it
 * (a room's teammates would drift and be healed back). For screenshots:
 * `ps.versus('arena')` opens the Arena's screen, `ps.versus('queue')` its
 * matchmaking screen with no match behind it (`ps.versus('queue', 1)` goes
 * on to "Partida encontrada!"), and `ps.versus('splash')` puts the running
 * match's opening splash up again (again takes it down).
 */
let devSplash: ReturnType<ArenaMode['versusSplash']> | null = null
const devVersus = async (cmd?: string, arg?: number | string, third?: string) => {
  const a = await loadArena()
  const num = typeof arg === 'number' ? arg : undefined
  const g = run?.coop?.runner.game
  const me = g ? g.players[run!.coop!.runner.slot] : undefined
  if (cmd === 'arena') return showArena()
  if (cmd === 'queue') {
    endRun()
    const queue = a.arenaQueue(ui, input, { name: arenaName(), pick: arenaStart() }, arenaFormat(), () => showArena())
    setScreen(queue)
    if (arg) void queue.filled().then(() => queue.found())
    return 'Arena: matchmaking screen'
  }
  if (cmd === 'splash') {
    if (devSplash) return (devSplash.dispose(), (devSplash = null), 'splash down')
    if (!g?.versus) return 'ps.versus: start a match first (ps.versus())'
    devSplash = a.versusSplash(ui, g, run!.coop!.runner.slot)
    devSplash.progress(Math.round(num ?? 6), 10)
    return 'splash up'
  }
  if (cmd === 'time' || cmd === 'energy') {
    if (!g?.versus || !me?.versus) return 'ps.versus: start a match first (ps.versus())'
    const rules = rulesOf(g.versus)
    if (cmd === 'time') g.time = Math.max(0, rules.length - Math.max(0, num ?? rules.stretch + 5))
    else me.versus.energy = Math.max(0, Math.min(VERSUS.energy.cap, Math.round(num ?? VERSUS.energy.cap)))
    return { time: g.time, left: rules.length - g.time, energy: me.versus.energy }
  }
  const isMap = (v: unknown): v is MapId => Object.hasOwn(MAPS, String(v))
  const map = [cmd, arg, third].find(isMap) ?? null
  const quick = cmd === 'quick' || cmd === 'standard'
  const id = quick || cmd === undefined || isMap(cmd) ? arenaStart() : cmd
  const format = map ? (ARENA_FORMAT_IDS.find((f) => formatPlays(f, map)) ?? 'standard') : parseArenaFormat(quick ? cmd : arg)
  if (!isVersusPick(id)) return `ps.versus(starter, format?, map?): one of ${VERSUS_PICKS.join(', ')}; format 'standard' (4v4) or 'quick' (3v3); map ${Object.keys(MAPS).join(', ')}`
  void playArenaBots(id, format, map)
  return `Arena: ${id} vs bots (${format}${map ? `, ${map}` : ''})`
}

/**
 * Dev: the Arena's ranked side from the console. `ps.arena('hub', 'ranking')`
 * opens the hub on a tab (`profile`, `season`, `ranking`, `history`,
 * `rules`); `ps.arena('fake')` makes the API's reads answer made-up data
 * (`arena/fakes.ts`: a Great Ball profile, a history, a board) and the hub
 * act as signed in (`'off'` back to the API; a second argument stages Fair
 * Play and the protection meter: `fine`, `full`, `left`, `low`);
 * `ps.arena('queue', 'ranked')` stages the public queue's screen with fake
 * `queued` updates (`'casual'` too; a third `'match'` finds a match after a
 * few seconds, `'downgrade'` a ranked one that plays as casual, `'hold'`
 * holds the ticket for Fair Play and `'blocked'` refuses the Ranqueada for
 * it); `ps.arena('end', 'ranked')` ends the match against bots running now
 * as if it were that kind (`casual`, `room`, `practice`), a ranked one with
 * a fake RP change (protected with the `full` scenario);
 * `ps.arena('season', 'pre' | 'on')` shows the screens as in the pre-season
 * or in a season whatever the date (no argument: the clock again).
 */
const devArena = async (cmd?: string, arg?: string, then?: string): Promise<unknown> => {
  const a = await loadArena()
  if (cmd === 'hub') {
    showArenaHub(isArenaHubTab(arg) ? arg : 'profile')
    return `Arena hub: ${isArenaHubTab(arg) ? arg : 'profile'}`
  }
  if (cmd === 'fake') {
    fakeArena(arg !== 'off', isFakeScenario(arg) ? arg : 'fine')
    return arg === 'off' ? 'Arena: the API again' : `Arena: fake profile, history and board (${isFakeScenario(arg) ? arg : 'fine'})`
  }
  if (cmd === 'season') {
    stagePreseason(arg === 'pre' ? true : arg === 'on' ? false : null)
    return `Arena: ${arg === 'pre' ? 'pre-season' : arg === 'on' ? 'in season' : 'the clock decides'} (${preseason() ? 'pre-season' : 'season'})`
  }
  if (cmd === 'queue') {
    const kind: QueueKind = arg === 'casual' ? 'casual' : 'ranked'
    endRun()
    let timer = 0
    const waiting = a.arenaQueueLive(ui, input, { name: arenaName(), pick: arenaStart() }, kind, kind === 'ranked' ? 'standard' : arenaFormat(), () => (clearInterval(timer), showArena()))
    setScreen(waiting)
    let waited = 0
    const bots = ARENA_RANKED.queue.botsAfter[kind]
    if (then === 'blocked') {
      window.setTimeout(() => screen === waiting && waiting.blocked(64, () => devArena('queue', 'casual')), 1200)
      return `Arena: ${kind} queue refused for Fair Play (fake)`
    }
    const hold = then === 'hold' ? 48 : 0
    timer = window.setInterval(() => {
      if (screen !== waiting) return clearInterval(timer)
      waited++
      if (waited < hold) return waiting.update({ t: 'queued', kind, waited, found: 1, botsIn: bots, hold: hold - waited })
      const found = Math.min(5, 1 + Math.floor(waited / 2))
      if ((then === 'match' || then === 'downgrade') && waited >= 6) {
        clearInterval(timer)
        waiting.found({ t: 'matched', room: 'DEV00', team: 0, ranked: then === 'match' && kind === 'ranked', humans: then === 'downgrade' ? 1 : found })
        return
      }
      waiting.update({ t: 'queued', kind, waited, found, botsIn: Math.max(0, bots - waited) })
    }, 1000)
    return `Arena: ${kind} queue (fake)`
  }
  if (cmd === 'end') {
    const c = run?.coop
    if (!c?.versus?.local) return "ps.arena('end'): start a match against bots first (ps.versus())"
    const kind: MatchKind = arg === 'casual' || arg === 'room' || arg === 'practice' ? arg : 'ranked'
    fakeArena(true)
    c.versus.kind = kind
    const s = c.runner.game.versus
    if (s) c.runner.game.time = rulesOf(s).length
    return `Arena: ending as ${kind}`
  }
  return "ps.arena('hub', tab) · ('fake', scenario?) · ('queue', 'ranked' | 'casual', 'match' | 'downgrade' | 'hold' | 'blocked') · ('end', kind) · ('season', 'pre' | 'on')"
}

/**
 * Dev: stages the cosmetics (`data/arenaEffects.ts`, `render/arenaFx.ts`) in a run (`ps.startRun('charmander')`,
 * a co-op one) or a match against bots (`ps.versus('charmander')`). `ps.look({ trail: 'emberTrail', plate:
 * 'plateGold' })` puts those on this player's seat, over what it wears (`{}` keeps it; `ps.look('clear')` takes
 * everything off), and on the hub's profile too (a seat number after the look dresses that seat instead);
 * `ps.look('bots')` dresses every other seat at random; `ps.look('emote')` plays the equipped emote (as B does, in
 * a match); `ps.look('play', 'koSupernova')` plays a spawn, KO or goal effect at your feet. Returns the looks by
 * seat (no argument: with the effects' particle counts too). A run shows only what its mode does (`SLOT_MODES`).
 */
const devLook = (cmd?: Look | 'bots' | 'emote' | 'play' | 'clear', arg?: string | number) => {
  const c = run?.coop
  const g = c ? c.runner.game : run?.game
  if (!run || !g) return "ps.look: start a run or a match first (ps.startRun('charmander'), ps.versus())"
  const me = c ? c.runner.slot : 0
  const looks = g.players.map((p) => ({ ...lookOf(p.slot) }))
  if (cmd === undefined) return { looks, fx: arenaFxStats(), lean: detail.lean }
  if (cmd === 'emote') return c?.driver.send({ kind: 'emote' }), looks[me]
  if (cmd === 'play') {
    const id = String(arg)
    const def = effectIn('spawn', id) ?? effectIn('ko', id) ?? effectIn('goal', id)
    if (!def) return `ps.look('play', id): one of ${COSMETIC_IDS.filter((id) => ['spawn', 'ko', 'goal'].includes(slotOf(id))).join(', ')}`
    const p = localPlayer(c ? c.view.game : g)
    playBurst(def.burst, p.x, p.y, p.versus?.team ?? 0)
    return arenaFxStats()
  }
  if (cmd === 'bots') {
    const bySlot = (slot: CosmeticSlot) => COSMETIC_IDS.filter((id) => slotOf(id) === slot)
    looks.forEach((look, i) => {
      if (i === me) return
      for (const slot of COSMETIC_SLOTS) {
        const ids = bySlot(slot)
        if (ids.length > 0 && Math.random() < 0.8) look[slot] = ids[Math.floor(Math.random() * ids.length)]!
      }
      const skins = SKIN_LINES.map((line) => SKIN_IDS.filter((id) => SKINS[id].line === line)).map((ids) => ids[Math.floor(Math.random() * ids.length)]!)
      looks[i] = withSkins(look, skins)
    })
  } else if (cmd === 'clear') looks[me] = {}
  else if (cmd) {
    const seat = typeof arg === 'number' && looks[arg] ? arg : me
    looks[seat] = { ...looks[seat], ...parseLook(cmd) }
  }
  setLooks(looks)
  setLocalLook(looks[me] ?? {})
  return looks
}

/**
 * Dev: `ps.skin('charmanderSuit')` wears a skin (`data/skinCatalog.ts`) on this player's seat in the running run or
 * match (a seat number after it dresses that seat), in place of its line's other; the Pokémon shows it on every stage
 * it covers (`ps.startRun('charmander')`, `ps.evolve()`; the shiny with `ps.unlockShiny('charmander')`). `ps.skin('off')`
 * takes the seat's skins off; `ps.skin()` lists the skins and what each covers. Returns the seat's look.
 */
const devSkin = (id?: string, seat?: number) => {
  if (id === undefined) return Object.fromEntries(SKIN_IDS.map((s) => [s, SKINS[s].dexes]))
  const c = run?.coop
  const g = c ? c.runner.game : run?.game
  if (!run || !g) return "ps.skin: start a run or a match first (ps.startRun('charmander'), ps.versus('charmander'))"
  if (id !== 'off' && !isSkinId(id)) return `ps.skin(id): one of ${SKIN_IDS.join(', ')}`
  const me = c ? c.runner.slot : 0
  const looks = g.players.map((p) => ({ ...lookOf(p.slot) }))
  const at = seat !== undefined && looks[seat] ? seat : me
  looks[at] = id === 'off' ? withSkins(looks[at] ?? {}, []) : equip(looks[at] ?? {}, id)
  setLooks(looks)
  if (at === me) setLocalLook(looks[me] ?? {})
  return looks[at]
}

/**
 * Dev: the Arena's gem shop from the console (`gems.ts`, `ui/gemShop.ts`).
 * `ps.gems()` prints what the shop knows (and the look a match would carry);
 * `ps.gems('fake', 1250)` makes every call answer made-up data from that
 * balance, a third of the catalog owned, and the shop act as signed in
 * (`'off'` back to the API); `('balance', n)` sets the balance, `('own', id)`
 * owns a cosmetic (all without one), `('lock', id)` owns it locked, the
 * balance negative as after a refund of spent gems (`('lock')` unlocks it all,
 * the balance back to 0); `('return', 'chest')` comes back from a
 * checkout of that pack (`'never'`: the gems never land and the wait runs
 * out); `('cancel', 'bag')` comes back from one given up, on the "Não deu
 * certo?" sheet; `('refuse', 'cap')` turns every checkout down as the API would
 * (`'once'`: the welcome pack taken; no reason: none again); `('shop')`,
 * `('skins')` and `('locker')` open the Boutique's tabs; `('fetch')` asks the API now;
 * `('promo', '2026-11-28')` shows the gem promotions as on that Brasília day until a reload (null: today's);
 * `('run', 15)` makes the next results' gem line show as if the run's report brought 15 gems (faking).
 */
const devGems = (cmd?: string, arg?: string | number | null) => {
  if (cmd === 'fake') {
    fakeGems(arg !== 'off', typeof arg === 'number' ? arg : undefined)
    return arg === 'off' ? 'Gems: the API again' : `Gems: fake (${knownGems()?.balance ?? 0})`
  }
  if (cmd === 'balance') stageGems({ balance: Number(arg ?? 0) })
  else if (cmd === 'own') {
    if (arg !== undefined && !isCosmeticId(arg)) return `Cosmetics: ${COSMETIC_IDS.join(', ')}`
    stageGems({ own: arg === undefined ? 'all' : [arg] })
  } else if (cmd === 'lock') {
    if (arg !== undefined && !isCosmeticId(arg)) return `Cosmetics: ${COSMETIC_IDS.join(', ')}`
    stageGems({ lock: arg === undefined ? [] : [arg] })
  } else if (cmd === 'return') {
    showBoutique('shop', undefined, { ref: stageCheckout(isGemPackId(arg) ? arg : arg === 'never' ? 'never' : 'bag'), cancel: null })
  } else if (cmd === 'cancel') {
    if (!gemsFaked()) fakeGems(true)
    showBoutique('shop', undefined, { ref: 'dev-cancel', cancel: isGemPackId(arg) ? arg : 'bag' })
  } else if (cmd === 'refuse') stageRefusal(CHECKOUT_REFUSALS.find((r) => r === arg) ?? null)
  else if (cmd === 'shop' || cmd === 'skins' || cmd === 'locker') showBoutique(cmd)
  else if (cmd === 'fetch') void fetchGems().then((s) => console.info('gems', s))
  else if (cmd === 'promo') {
    const day = arg === undefined || arg === null ? null : typeof arg === 'string' && isDayKey(arg) ? arg : undefined
    if (day === undefined) return "ps.gems('promo', 'YYYY-MM-DD' | null)"
    holdPromoDay(day)
    showTitle()
    return { day: promoDay(), promo: promoOf(promoDay()) }
  } else if (cmd === 'run') {
    if (!gemsFaked()) fakeGems(true)
    stagedRunGems = typeof arg === 'number' ? arg : GEM_PLAY.run.gems
    return `The next results' gem line: +${stagedRunGems}`
  } else if (cmd !== undefined)
    return "ps.gems() · ('fake', balance? | 'off') · ('balance', n) · ('own', id?) · ('lock', id?) · ('return', pack | 'never') · ('cancel', pack?) · ('refuse', 'cap' | 'once'?) · ('shop') · ('skins') · ('locker') · ('fetch') · ('promo', day | null) · ('run', n?)"
  // In a run or a match, each seat's look as the shell holds it.
  return { faked: gemsFaked(), gems: knownGems(), look: equippedLook(), seats: run ? run.game.players.map((p) => lookOf(p.slot)) : null }
}

/**
 * Dev: the secret bases' screens over the lobby (`ui/baseEditor.ts`, `ui/baseBoard.ts`, `ui/carpentry.ts`), the realm's
 * calls and the gems faked (`fakeRealm`: furnished demo bases, `realm/demoBases.ts`) unless `real`: `ps.base()` opens
 * the editor, `ps.base('board')` the trail's board (Visitar shows the base on the board), `ps.base('carpentry')` Bibarel's.
 */
const devBase = async (cmd: 'editor' | 'board' | 'carpentry' = 'editor', real = false) => {
  const { fakeRealm, openBaseBoard, openBaseEditor, openCarpentry, realmFaked } = await realmMode()
  if (!real && !realmFaked()) {
    fakeRealm(true)
    if (!gemsFaked()) fakeGems(true)
  }
  const back = () => showTitle()
  if (cmd === 'board') setScreen(openBaseBoard(ui, input, { close: back, visit: null, city: null }))
  else if (cmd === 'carpentry') setScreen(openCarpentry(ui, input, { close: back, signIn: accountsEnabled ? () => askAccount('carpentry', { to: 'carpentry' }) : null }))
  else setScreen(openBaseEditor(ui, input, { close: back }))
}

// `ps.biome('cave')` walks to the nearest cave region and `ps.weather('rain')` stages the sky for screenshots (it holds until the next scheduled change).
/** Dev only (`ps.map`): the map archetype held for the runs started until a reload. */
let devMap: MapArchetypeId | null = null

/** Dev only: rebuilds a run's map as archetype `id` (its cells, and the breakables, placed again around the new terrain). */
const setDevMap = (g: Game, id: MapArchetypeId) => {
  setArchetype(g, id)
  g.props.length = 0
}

if (import.meta.env.DEV) {
  const withRun = (fn: (g: Game) => void) => (run ? fn(run.game) : console.warn('ps: start a run first'))
  Object.assign(window, {
    ps: {
      run: () => run,
      startRun,
      // The open map's roamers (`game/questSave.ts`): what the next run brings along (`wildOf`); `ps.wild('azelf')` deals the next unranked run a seed whose draw brings that roamer (`'shiny'`: a caught lake legend back shiny, or one the save keeps shiny, `shinyRoamers`).
      wild: (legend?: string, shiny?: 'shiny') => {
        const wild = wildOf(loadSave())
        if (legend === undefined) return wild
        if (!isRoamer(legend)) return `Roamers: ${ROAMER_IDS.join(', ')}`
        const from = Date.now()
        for (let seed = from; seed < from + 200_000; seed++) {
          const roam = createQuests(seed, wild, false).roam
          if (roam?.legend !== legend || (shiny === 'shiny' && !roam.shiny)) continue
          upcoming = planRun(seed, undefined, undefined, upcoming.legend)
          return { seed, legend, left: roam.left, again: roam.again === true, shiny: roam.shiny, wild }
        }
        return `${legend} doesn't roam this save's runs${shiny ? ' shiny' : ''} (caught with its shiny, or its turn hasn't come)`
      },
      // Sheets loaded (their decoded MB now and at peak; `true` starts a new peak) and frame silhouettes cached right now (`render/sprites.ts`).
      sprites: (resetPeak = false) => ({ ...spriteMemory(resetPeak), overlays: overlayStats(), dressed: wearMemory(resetPeak) }),
      // The canvases each cache holds now (`heldCanvasesBy`), heaviest first, and their sum (`heldCanvases`, the crash report's numbers).
      // The budget they're held under (`holdCanvasBudget`), the room the caches give themselves (`canvasRoom`), what the checks did and the canvases lost.
      canvases: () => ({ total: heldCanvases(), by: heldCanvasesBy(), budget: canvasBudget(), room: { ...canvasRoom }, checks: { ...budgetStats }, losses: { ...canvasLosses } }),
      coop: devCoop,
      realm: devRealm,
      versus: devVersus,
      arena: devArena,
      /** The wearables (`ui/wearFitting.ts`, loaded on demand): `ps.wear('topHat')` on your Pokémon in a run or a match, `ps.wear('fit', 'topHat')` the gallery. */
      wear: (cmd?: string, arg?: unknown, more?: unknown, extra?: unknown) =>
        import('./ui/wearFitting').then((m) =>
          m.devWear({ seat: () => (run ? (run.coop?.runner.slot ?? 0) : null), seats: () => run?.game.players.length ?? 0 }, cmd, arg, more, extra),
        ),
      /** The head rig tool (`ui/rigTool.ts`, loaded on demand): `ps.rig(152)` shows a variant's rig over its frame and fixes it by hand (`'6:megaX'`, `'502s'`; `ps.rig(25, { dir: 2, item: 'crown' })`). */
      rig: (variant?: unknown, opts?: Parameters<typeof import('./ui/rigTool').openRig>[1]) => import('./ui/rigTool').then((m) => m.openRig(variant, opts)),
      look: devLook,
      /** Natal 2026's looks (`ui/xmasDev.ts`, loaded on demand): `ps.xmas()` the collection's table, `('strip', id)` an effect's frames, `('gift', id)` a piece as its present, `('styles')` its Trainer Card styles on. */
      xmas: (cmd?: string, arg?: unknown, opts?: unknown) => import('./ui/xmasDev').then((m) => m.devXmas(cmd, arg, opts)),
      /** The Poké Realm's art (`ui/realmArtDev.ts`, loaded on demand): `ps.realmArt('plaza')` a town room (`'pier'`, `'cafe'`, `'trail'`; `g` its geometry), `'bases'` the base interiors, `'furniture'` the catalog. */
      realmArt: (view?: import('./ui/realmArtDev').RealmArtView, opts?: Parameters<typeof import('./ui/realmArtDev').openRealmArt>[1]) =>
        import('./ui/realmArtDev').then((m) => m.openRealmArt(view, opts)),
      /**
       * A Poké Realm mini game on its own, over whatever is on screen (`realm/games/registry.ts`): `ps.minigame('fishing')`,
       * a table game against the bot (`'fourInRow'`, `'typeDuel'`, the café's 4-seat `'ludo'` and `'unown'`, Natal's `'snowFight'`; `ps.minigame('ludo', 'auto')`
       * lets the bot play your seat too). Its claim goes to the API (or `ps.realm('fake')`'s fakes).
       */
      minigame: devMinigame,
      /**
       * Shadow Pokémon (`game/shadow.ts`): `ps.shadow('charmander')` owns it as a Shadow and plays it so from the next run,
       * `ps.shadow('charmander', 'ready')` fills its heart gauge, `('purified')` purifies it, `('off')` plays it Normal, `('drop')` forgets it.
       */
      /** The partner select on `id` (the save's partner by default; its Shadow row, `ui/shadowPick.ts`) and the Pokédex (its Shadow marks, the regional forms), for staging. */
      select: (id: string = loadSave().partner) => (Object.hasOwn(PLAYABLE, id) ? showMenu(id as PlayableId) : 'ps.select: a Pokémon id'),
      pokedex: () => (endRun(), setScreen(pokedexScreen(ui, input, () => showTitle(), showPcBox))),
      shadow: (id: string = loadSave().partner, how: 'own' | 'ready' | 'purified' | 'off' | 'drop' = 'own') => {
        if (!Object.hasOwn(PLAYABLE, id)) return 'ps.shadow: a Pokémon id'
        const pid = id as PlayableId
        updateSave((s) => {
          const owned = grantShadow(s.shadows, pid)
          const e = owned[pid]!
          const next = how === 'drop' ? Object.fromEntries(Object.entries(s.shadows).filter(([k]) => k !== pid))
            : how === 'ready' ? { ...owned, [pid]: { ...e, steps: purifySteps(pid) } }
            : how === 'purified' ? { ...owned, [pid]: { ...e, steps: purifySteps(pid), purified: true } }
            : how === 'off' ? pickShadow(owned, pid, false)
            : pickShadow(owned, pid, true)
          return { ...s, shadows: next }
        })
        return loadSave().shadows[pid] ?? 'dropped'
      },
      /**
       * The Rocket Game Corner (faked API): `ps.corner('prizes')` or `ps.corner('tokens')` opens the counter on that page,
       * `ps.corner('stage', 5000)` sets the faked tokens (a second number the Koffing Sweep level, a third the tokens it paid today:
       * `ps.corner('stage', 5000, 3, 1500)` is its half pay, 2250 its free play), `ps.minigame('slots')` and
       * `ps.minigame('sweep')` its games; `ps.realm('room', 'gameCorner')` walks into the room.
       */
      corner: async (cmd: string = 'prizes', tokens?: number | string, level?: number, won?: number) => {
        const [{ fakeRealm }, { stageCorner, rigSpin }, { openCornerCounter }] = await Promise.all([realmMode(), import('./realm/cornerApi'), import('./ui/cornerCounter')])
        fakeRealm(true, accountHandle() ?? 'you')
        if (cmd === 'win') return rigSpin(String(tokens ?? 'seven'))
        if (cmd === 'stage') return stageCorner(typeof tokens === 'number' ? tokens : undefined, level, won)
        if (cmd !== 'prizes' && cmd !== 'tokens') return "ps.corner: 'prizes', 'tokens' or 'stage'"
        return setScreen(openCornerCounter(ui, input, { tab: cmd, close: () => showTitle() }))
      },
      /**
       * The claw machine's faked state (after `ps.realm('fake')`, open it with `ps.minigame('claw')`): `ps.claw()` puts the week's
       * first plush one miss short of sure, `ps.claw(2, 4)` 4 misses on the week's third plush, `ps.claw(2, 4, 9)` also 9 credits used today.
       */
      claw: async (index?: number, misses?: number, used?: number) => (await import('./realm/clawApi')).stageClaw(index, misses, used),
      /**
       * The Zona Safári with the faked API (`ps.realm('fake')` on, then its screen): `ps.safari()`. `ps.safari('sure')` puts the guarantee in the next
       * session, `ps.safari('catch')` makes every ball hold and `ps.safari('flee')` every ball break and its Pokémon run (`'real'` back to the dice), `ps.safari('dry', 3)` sets the sessions
       * without a new family and `ps.safari('used', 2)` the sessions used today. `ps.safari('habitat', 'marsh')` holds a preserve, `ps.safari('meet', 'mimikyu')` makes that the next encounter
       * (`('meet', 'mimikyu', true)` shiny), `ps.safari('grass')` sets the grass off now and `ps.safari('phase')` prints where the game is.
       * `ps.safari('hour', 'night')` holds a time of day (`dawn`, `day`, `dusk`, `night`; null back to the clock), `ps.safari('contest', true)` holds the
       * Concurso de Insetos open (false closed, null back to the calendar), `ps.safari('dex', 'marsh')` fills a habitat's Pokédex but for one (`('dex', 'marsh', 'all')`,
       * `'half'`, `'empty'`), `ps.safari('sneakup')` sets the partner just behind the first wanderer, sneaking (`('sneakup', 'front')` where it looks), and `ps.safari('stalk')` meets it now,
       * `ps.safari('prize', 1)` puts that contest place's prizes in the gift box (on a field of 40),
       * `ps.safari('done', 'meadow')` marks a habitat completed before its residents grew, `ps.safari('rewards', 'cove')` puts a completed habitat's gifts
       * in the gift box (the cove's with the Ovo de Manaphy, whose hatching plays as it opens),
       * and `ps.safari('say', text)` puts a line in the message box (to check that it fits).
       * `ps.safari('lose')` loses the next action's answer on the way back (the action still applies; the screen asks again with the same turn),
       * `ps.safari('lose', 'always')` every one (the error over the scene; Try again resumes the session), `ps.safari('lose', null)` none.
       * Natal's Safári de Natal: `ps.safari('natal', '2026-12-20')` moves the missions' clock to that Brasília day (the opening day's snow with
       * `'2026-12-12'`, the deepest from `'2026-12-22'`; a day after `'2027-01-04'` shows the three at home in the cove; `false` back to now) and
       * prints where the winter families stand and their shares in each habitat by day; open the Zone after it (`ps.safari()`), since its snow and
       * its faked sessions read the day as they start. `ps.safari('meet', 'cubchoo')` then makes one the next encounter.
       */
      safari: async (
        what?: 'sure' | 'catch' | 'flee' | 'real' | 'dry' | 'used' | 'habitat' | 'meet' | 'grass' | 'phase' | 'hour' | 'contest' | 'dex' | 'sneakup' | 'stalk' | 'prize' | 'say' | 'done' | 'rewards' | 'lose' | 'natal',
        arg?: number | string | boolean | null,
        shiny?: boolean | string,
      ) => {
        await devRealm('fake')
        if (what === undefined) return devMinigame('safari')
        if (what === 'natal') {
          if (arg !== undefined) setToday(typeof arg === 'string' ? new Date(`${arg}T12:00-03:00`) : null)
          return (await import('./realm/games/safariDev')).winterReport(brasiliaDay(today()))
        }
        const { stageSafari } = await import('./realm/safariApi')
        const { safariDev } = await import('./realm/games/safari')
        const { isSafariHabitat } = await import('./data/safari')
        if (what === 'sure') return stageSafari({ sure: true })
        if (what === 'dry') return stageSafari({ dry: typeof arg === 'number' ? arg : 0 })
        if (what === 'used') return stageSafari({ used: typeof arg === 'number' ? arg : 0 })
        if (what === 'habitat') return stageSafari({ habitat: isSafariHabitat(arg) ? arg : null })
        if (what === 'meet') return stageSafari({ next: typeof arg === 'string' && (HATCHLING_IDS as readonly string[]).includes(arg) ? (arg as HatchlingId) : null, shiny: shiny === true })
        if (what === 'hour') return stageSafari({ daypart: arg === 'dawn' || arg === 'day' || arg === 'dusk' || arg === 'night' ? arg : null })
        if (what === 'contest') return stageSafari({ contest: typeof arg === 'boolean' ? arg : null })
        if (what === 'dex') return isSafariHabitat(arg) ? stageSafari({ dex: { habitat: arg, fill: shiny === 'all' || shiny === 'empty' || shiny === 'half' ? shiny : 'almost' } }) : null
        if (what === 'sneakup') return safariDev.run?.sneakUp(arg === 'front')
        if (what === 'lose') return stageSafari({ lose: arg === null ? null : arg === 'always' ? 'always' : 'once' })
        if (what === 'done') return isSafariHabitat(arg) ? stageSafari({ done: [arg] }) : null
        if (what === 'rewards') {
          const { fakeRewards } = await import('./realm/safariApi')
          return isSafariHabitat(arg) ? stageGifts(fakeRewards(arg).map((g) => ({ ...g, id: `${g.id}-${Date.now()}` }))) : null
        }
        if (what === 'prize') {
          const { CONTEST_GIFTS } = await import('./data/safari')
          const { contestPrize } = await import('./realm/games/safari.rules')
          const rank = typeof arg === 'number' ? arg : 1
          const prize = contestPrize(rank, 40)
          return prize ? stageGifts(CONTEST_GIFTS[prize].map((content, i) => ({ id: `dev-contest-${rank}-${i}-${Date.now()}`, content, reason: { kind: 'bugContest', rank } as const }))) : null
        }
        if (what === 'stalk') return safariDev.run?.stalk()
        if (what === 'say') return safariDev.run?.say(String(arg ?? ''))
        if (what === 'grass') return safariDev.run?.rustle()
        if (what === 'phase') return { game: safariDev.run?.phase() ?? null, battle: safariDev.run?.battle() ?? null, wanderers: safariDev.run?.wanderers() ?? null }
        return stageSafari({ catches: what === 'catch', flees: what === 'flee' })
      },
      /**
       * The Escavação on fakes (`realm/digApi.ts`): `ps.dig()` opens it with the faked API. `ps.dig('golden')` forces the next wall golden,
       * `ps.dig('fossil', 'cranidos')` a fossil of that family (a Galar one's half the lab lacks: `ps.dig('fossil', 'dracozolt')`), `ps.dig('box')` Meltan's Mystery Box in it, `ps.dig('diamond')` Diancie's pink diamond (`ps.dig('box', 'shiny')` makes the next one dug out shiny, `'plain'` never; otherwise it rolls its chance, `realm/games/digLegends.ts`, from this save's legends), `ps.dig('dry', 10)` sets the guarantee's streak, `ps.dig('used', 3)` the walls used
       * today, `ps.dig('lacking', [])` the fossils lacked (all of them by default), `ps.dig('held', ['bird'])` the Galar halves waiting in the lab (none by default), `ps.dig('crack')` the open wall one hit short of collapse, `ps.dig('peek')` where the open wall hides things and the layers left, `ps.dig('partner', 'ralts')` a partner's powers for the next wall, `ps.dig('soft')` a next wall one layer deep with far more crack, to stage a whole dig.
       */
      dig: async (what?: 'golden' | 'fossil' | 'box' | 'diamond' | 'dry' | 'used' | 'lacking' | 'held' | 'crack' | 'peek' | 'partner' | 'soft', arg?: unknown) => {
        const { stageDig, crackFakeWall, peekFakeWall } = await import('./realm/digApi')
        const { DIG_FOSSIL_FAMILIES, GALAR_HALVES } = await import('./data/digTreasures')
        if (what === 'golden') return stageDig({ golden: true })
        if (what === 'box') return stageDig({ box: true, ...(arg === 'shiny' || arg === 'plain' ? { shiny: arg === 'shiny' } : {}) })
        if (what === 'diamond') return stageDig({ diamond: true, ...(arg === 'shiny' || arg === 'plain' ? { shiny: arg === 'shiny' } : {}) })
        if (what === 'fossil') return stageDig({ fossil: arg === null ? null : DIG_FOSSIL_FAMILIES.find((f) => f === arg) ?? DIG_FOSSIL_FAMILIES[0] })
        if (what === 'dry') return stageDig({ dry: Number(arg ?? 10) })
        if (what === 'used') return stageDig({ used: Number(arg ?? 0) })
        if (what === 'lacking') return stageDig({ lacking: Array.isArray(arg) ? DIG_FOSSIL_FAMILIES.filter((f) => (arg as unknown[]).includes(f)) : DIG_FOSSIL_FAMILIES })
        if (what === 'held') return stageDig({ held: Array.isArray(arg) ? GALAR_HALVES.filter((h) => (arg as unknown[]).includes(h)) : [] })
        if (what === 'soft') return stageDig({ soft: true })
        if (what === 'partner') return stageDig({ partner: typeof arg === 'string' ? arg : null })
        if (what === 'crack') return crackFakeWall()
        if (what === 'peek') return peekFakeWall()
        const { fakeRealm } = await import('./realm/api')
        fakeRealm(true, 'you')
        const { openGame } = await import('./realm/games/registry')
        const save = loadSave()
        let screen: { dispose: () => void } | null = null
        screen = await openGame(document.body, 'dig', { input, partner: save.partner, shiny: false, realm: null, table: null, you: 0, close: () => screen?.dispose() })
        return 'Escavação: real API off, fakes on'
      },
      /**
       * A mini game's Placar (`realm/games/board.ts`) over whatever is on screen: `ps.realmBoard('fishing')`, `('arcade')`
       * the arcade's games in tabs, a second `'week'` on the week. `ps.realm('fake')` first fakes the boards.
       */
      realmBoard: async (game?: unknown, period?: unknown) => {
        const { isMinigameId, MINIGAME_IDS, MINIGAMES } = await import('./data/minigames')
        const { isGameBoardPeriod } = await import('./realm/boards')
        const games = game === 'arcade' ? MINIGAME_IDS.filter((g) => MINIGAMES[g].where === 'arcade') : isMinigameId(game) ? [game] : game === undefined ? MINIGAME_IDS : null
        if (!games) return `ps.realmBoard: ${['arcade', ...MINIGAME_IDS].join(', ')}`
        const { openGameBoard } = await import('./realm/games/board')
        return openGameBoard(document.body, games, { period: isGameBoardPeriod(period) ? period : 'day', close: () => {} })
      },
      /**
       * Fishing's staging (`realm/games/fishing.ts`, open it with `ps.minigame('fishing')`): `ps.fishing('feebas')` makes
       * that the next bite, at once (`shinyGyarados`, `wailmer`, `boot`…); a second `true` turns on the autopilot (casts,
       * hooks and reels by itself; `ps.fishing(null, false)` off); `ps.fishing()` prints it (its `phase` too). A third `true`
       * makes the next faked claim that hooks a Wishiwashi again bring its shiny (`ps.realm('fake')` first).
       */
      fishing: async (next?: unknown, auto?: boolean, shiny?: boolean) => {
        if (shiny !== undefined) (await import('./realm/api')).fakeClaims.shiny = shiny
        const { fishingDev } = await import('./realm/games/fishing')
        const { CATCH_IDS, isCatchId } = await import('./realm/games/fishing.rules')
        if (next !== undefined && next !== null && !isCatchId(next)) return `ps.fishing: ${CATCH_IDS.join(', ')}`
        if (next !== undefined) fishingDev.next = next
        if (auto !== undefined) fishingDev.auto = auto
        return fishingDev
      },
      skin: devSkin,
      gems: devGems,
      candyGoal: devCandyGoal,
      /** Natal 2026's Meta da comunidade (`devPresentGoal` in `src/presentGoal.ts`): `ps.presentGoal(9_900_000)` fakes the presents counted, `(null)` drops the fake, `('fetch')`, `('reset')`; no argument prints the numbers. */
      presentGoal: devPresentGoal,
      /**
       * `ps.festival(...)` (`devFestival`), plus `ps.festival('open')`: the lobby goes to the plaza and opens the festival's sheet,
       * and `('stage', n)`: the plaza shows stage 0 to 4 as if the festival ran, whatever the day (null goes back to the pot's).
       */
      festival: (cmd?: Parameters<typeof devFestival>[0] | 'open' | 'stage', arg?: number | string | null) => {
        if (cmd === 'stage') {
          devPlazaStage = isPlazaStage(arg) ? arg : null
          visitorsAt = -1
          return plazaFestival()
        }
        if (cmd !== 'open') return devFestival(cmd, arg)
        showTitle({ shop: 'festival' })
        return festivalView()
      },
      showTitle,
      showMenu,
      theme: currentTheme,
      /** `ps.sfx('giftOpen')` plays a sound effect by name (`SFX` in `engine/audio.ts`; Natal's: `giftPickup`, `giftOpen`, `treeBell`). */
      sfx: (name: Sfx) => playSfx(name, 0),
      /**
       * The Rádio (`src/radio.ts`): `ps.radio()` prints its state, the track playing and the tracks open; `('open')` opens
       * its sheet (through the lobby's button when it shows); `('unlock')` opens every track for a look, until a reload.
       */
      radio: (cmd?: 'open' | 'unlock') => {
        if (cmd === 'unlock') unlockAllTracks()
        if (cmd === 'open') {
          const button = [...ui.querySelectorAll<HTMLElement>('.radio-chip, button.radio-pill')].find((b) => b.offsetParent !== null)
          if (button) button.click()
          else openRadio(ui, input, () => {})
        }
        return { ...radio(), playing: nowPlaying(radio()), sounding: radioSounding(), theme: currentTheme(), open: openTracks() }
      },
      lobbyTheme: devLobbyTheme,
      /** `ps.quality('lean')` pins lean drawing (`'full'` full detail, `'auto'` back to the governor); returns the governor's state. */
      quality: (pin?: 'auto' | 'lean' | 'full') => {
        if (pin) qualityPin = pin
        detail.lean = drawsLean()
        return { pin: qualityPin, drawing: detail.lean ? 'lean' : 'full', safe: detail.safe, governor: { ...governor } }
      },
      /**
       * `ps.safeMode(true)` turns safe mode on as Ajustes would (`false` off, `'auto'` back to the crashes);
       * `ps.safeMode(2)` sets the crashes' level (0 to 2) as if they had come. Returns its stored state and the level drawn.
       */
      safeMode: (choice?: boolean | SafeChoice | SafeLevel) => {
        if (typeof choice === 'number') setSafeLevel(choice)
        else if (choice !== undefined) setSafeMode(choice === true ? 'on' : choice === false ? 'off' : choice)
        return { on: safeModeOn(), drawn: safeModeLevel(), ...loadSafeMode() }
      },
      /**
       * `ps.wipeCanvases()` blanks the caches' canvases and the screen as iOS does unannounced; the canvas watch redraws them within seconds.
       * `ps.wipeCanvases(true)` blanks the sprite sheets' bitmaps too, as an iPad's GPU process giving way does (`checkSheets` drops and reloads them). Returns its counts.
       */
      wipeCanvases: async (sheets = false) => {
        const blanked = sheets ? await blankSheets() : 0
        wipeCanvases()
        ctx.clearRect(0, 0, canvas.width, canvas.height)
        return { ...canvasLosses, blanked }
      },
      spawn: devSpawn,
      alpha: devAlpha,
      mega: devMega,
      tera: devTera,
      evolve: devEvolve,
      ability: devAbility,
      event: devEvent,
      field: devField,
      challenge: devChallenge,
      coopBoard: devCoopBoard,
      era1: devEra1,
      winBoard: devWinBoard,
      hall: devHall,
      otherDevice: devOtherDevice,
      dex: () => loadSave().dex,
      dexSee: (region?: DexRegion | 'all', missing?: number) => {
        const out = dexSee(region, missing)
        if (screen?.el.classList.contains('title-home')) showTitle()
        return out
      },
      /** Catches species until the Pokédex holds `n` (`ps.dexCatch('25%')`: exactly that milestone), its milestones' gifts waiting in the lobby's box. */
      dexCatch: (n?: Parameters<typeof dexCatch>[0]) => {
        const out = dexCatch(n)
        if (screen?.el.classList.contains('title-home')) showTitle()
        return out
      },
      /** Sets a Pokémon's mastery runs, prizes paid (`ps.mastery('charmander', 39)`); `('late')` stages the lobby's notice of older runs, `('reset')` forgets the counts. */
      mastery: (id?: Parameters<typeof devMastery>[0], runs?: number) => {
        const out = devMastery(id, runs)
        if (screen?.el.classList.contains('title-home')) showTitle()
        return out
      },
      /** Opens the combo album; with a number, its first `n` pages filled first (`ps.combos(5, 12)`: 12 pairs each; 0 empties it), as saved. */
      combos: (n?: number, pairs?: number) => {
        endRun()
        const out = n === undefined ? loadSave().combos : stageCombos(n, pairs)
        setScreen(comboAlbum(ui, input, () => showTitle()))
        return out
      },
      /** Plays an error report's `replay` (the JSON string from PostHog) again: a simulation error throws here at the same tick. */
      replay: (json: string) => {
        const replay = parseReplay(JSON.parse(json))
        if (!replay) return 'Not a replay'
        // The report's `version` is the commit to check out when the rules differ.
        if (rulesStanding(replay.rules) !== 'same') console.warn(`ps: the replay plays by rules ${replay.rules}, this build by ${RULES_VERSION}: it may end elsewhere`)
        return resimulate(replay)
      },
      /** The top-down meadow the lobby stands on: its wanderers, the partner and the camera. */
      meadow: () => scene,
      /**
       * The Dojo: `ps.dojo('charmander')` starts a training session with that Pokémon at once (its saved build on), and
       * `ps.dojo()` walks the lobby there, Machoke's hello and the partner select included (`ps:dojoSeen` gone: the first visit's).
       */
      dojo: (id?: PlayableId) => {
        if (id) return void startDojo(id)
        showTitle({ shop: 'dojo' })
      },
      /**
       * The first visit's training run (`startTutorial`) with the save's partner: `ps.tutorial()` plays it from the
       * start, `ps.tutorial('boss')` jumps to a lesson once it's up (`move`, `fight`, `xp`, `wave`, `ball`, `boss`, `end`).
       * It logs how it ended (`{ how, step }`) and goes back to the lobby.
       */
      tutorial: (step?: TutorialStepId) =>
        void startTutorial((end) => {
          console.info('ps: tutorial', end)
          showTitle()
        }).then(() => {
          if (step && run?.tutorial) jumpTutorial(run.game, step)
        }),
      /**
       * The Estádio: `ps.stadium()` goes there, south of home, Ninjask's hello included (the first visit's long one
       * after `localStorage.removeItem('ps:stadiumSeen')`), then the Arena's screen.
       */
      stadium: () => showTitle({ shop: 'stadium' }),
    // The Laboratório: `ps.lab()` walks there, `ps.lab(true)` lands with its sheet open.
    lab: (instant = false) => showTitle({ shop: 'lab', instant }),
      /**
       * Como jogar a Arena (`ui/arenaGuide.ts`): `ps.arenaGuide()` opens it as from the Arena screen, `('first')` as before a
       * first match (Pular, Jogar!), `('quick')` on the 3v3; `('reset')` forgets it was shown
       * (device and save), so the Arena's next Treino, queue or room opens it first; `('due')` prints whether it would.
       */
      arenaGuide: (arg?: 'first' | 'quick' | 'reset' | 'due') => {
        if (arg === 'reset') return forgetArenaGuide()
        if (arg === 'due') return arenaGuideDue()
        showArenaGuide(arg === 'quick' ? 'quick' : 'standard', arg === 'first', () => showArena())
      },
      /**
       * Leavanny's Boutique on the plaza's north-west: `ps.boutique()` walks the lobby there, Leavanny's hello included (the first
       * visit's long one after `localStorage.removeItem('ps:boutiqueSeen')`, which brings back the NOVO tags too), then its sheet;
       * `ps.boutique('open')` lands there with the sheet open at once (`'skins'` on Skins, `'locker'` on Visual).
       */
      /** The lobby tour (`ui/lobbyTour.ts`): `ps.tour()` brings the lobby up with Rotom's spotlight on it and prints how it ended. */
      tour: () => showLobbyTour((end) => console.info('ps.tour', end)),
      /** Modos de jogo (`ui/gameModes.ts`): a pick lands back on the lobby with that mode. */
      modes: () => setScreen(openGameModes(ui, input, { current: loadLobbyMode(), onPick: (id) => (saveLobbyMode(id), showTitle()), close: () => showTitle() })),
      /** The secret bases' screens with fakes: `ps.base()` the editor, `ps.base('board')`, `ps.base('carpentry')` (`devBase`). */
      base: devBase,
      boutique: (cmd?: 'open' | 'skins' | 'locker') => (cmd ? showBoutique(cmd === 'open' ? 'shop' : cmd) : showTitle({ shop: 'boutique' })),
      /**
       * Bibarel's carpentry on the plaza's north-east: `ps.carpentry()` walks the lobby there, Bibarel's hello included (the first
       * visit's long one after `localStorage.removeItem('ps:carpentrySeen')`), then its sheet (`ui/carpentry.ts`).
       */
      carpentry: () => showTitle({ shop: 'carpentry' }),
      /**
       * The Kecleon plaza: `ps.plaza(3)` shows the shop's building at that level (1 to 5, until the next reload; `ps.plaza(0)`
       * goes back to the save's) and the lobby pans there for a look, cards out; Esc or Enter comes back.
       */
      plaza: (level?: number) => {
        if (level === 0) devPlazaLevel = null
        else if (level !== undefined) devPlazaLevel = SHOP_LEVEL_IDS.find((l) => l === level) ?? devPlazaLevel
        showTitle({ shop: 'look' })
        return plazaLevel()
      },
      /**
       * Meowth's caravan: `ps.caravan(true)` forces it in (the next weekend day's stock, and the shop to the Kecleon Mart if
       * it's lower), `ps.caravan(false)` keeps it away, `ps.caravan()` goes back to the calendar; the lobby heads for it.
       */
      caravan: (on?: boolean) => {
        setDevCaravan(on ?? null)
        if (on) updateSave((s) => (s.shop.level >= CARAVAN.minLevel ? s : { ...s, shop: { ...s.shop, level: CARAVAN.minLevel } }))
        shopLevel = loadSave().shop.level
        visitorsAt = -1
        showTitle({ shop: 'look' })
        return plazaVisitors(loadSave())
      },
      /** Sets the loyalty card's stamps (`ps.stamps(7)`; one short of the next milestone without an argument). Returns the shop. */
      stamps: (n?: number) => {
        updateSave((s) => ({ ...s, shop: { ...s.shop, stamps: Math.max(0, n ?? (nextMilestone(s.shop.stamps)?.stamps ?? 101) - 1) } }))
        visitorsAt = -1
        showTitle()
        return loadSave().shop
      },
      /**
       * Puts a seasonal stall on the plaza (`ps.stall('halloween')`, `'christmas'`; `null` none; no argument: the calendar's) and
       * goes there; `ps.stall('halloween', true)` opens its shelf in the shop.
       */
      stall: (id?: StallId | null, shop = false) => {
        if (id && !STALL_IDS.includes(id)) return `Stalls: ${STALL_IDS.join(', ')}`
        setDevStall(id)
        visitorsAt = -1
        showTitle(shop ? { shop: 'shop', shelf: 'stall' } : { shop: 'look' })
        return plazaVisitors(loadSave())
      },
      /** The camouflage easter egg on demand: the lobby goes to the shop and the counter looks empty until you talk. */
      surprise: () => {
        devSurprise = true
        showTitle({ shop: 'shop' })
      },
      /**
       * Natal 2026 (`data/christmas.ts`): `ps.natal('2026-12-24')` moves the missions' clock to that Brasília day and rebuilds the
       * lobby (`'2026-12-08'` to `'2026-12-11'` the countdown: the card, the present, the snow, and the Realm's construction site
       * once it's opened again; `'2026-12-12'` the opening day; `'2026-12-22'` to `'2026-12-25'` the Christmas Night, the Festa de Natal to players), `ps.natal(false)` goes back to now, and `ps.natal()` only prints
       * where today stands: the day, its standing, the event's phase, the days until it opens and the days left.
       */
      natalDecor: natalDecorDev((opts) => showTitle(opts)),
      /** Natal 2026's snow in the Arena (`ui/natalArena.ts`): `ps.arenaSnow(0.5)` holds its depth, `(null)` back to the day's. */
      arenaSnow: arenaSnowDev,
      /** Natal 2026 in the Poké Realm (`realmNatalDev` in `ui/realmNatal.ts`): `('stage', 4)` the community tree's stage, `('day', 9)` the event day (its ornaments), `('night', true)`, `('eve', true)` the Christmas Night, `('depth', 0.5)`, `('fly')` the sleigh, `('winter', true)` before the Realm opens, `('reset')`. */
      realmNatal: realmNatalDev,
      /** The winter's life in the Poké Realm (`realmLifeDev` in `ui/realmLife.ts`): `('sky', 'heavy')` holds the hour's sky (`'fine'`, `'clear'`), `('wind', -0.8)`, `('pile', 1)` snow on every head, `('lights')` the room's night lights, `('relight')`, `('reset')`; no argument prints the weather and the forecast. */
      realmLife: realmLifeDev,
      /** Natal 2026's skating rink on the Realm's pier (`rinkDev` in `ui/realmNatalPier.ts`): `('smooth')` brings the smoother out now, `('fall')` makes the clumsy skater fall; no argument prints the rink. */
      rink: rinkDev,
      /** Natal 2026's Christmas grove on the Realm's trail (`ui/realmNatalGroveDev.ts`): `ps.grove()` what stands today, `('sudowoodo')` a sheet of Sudowoodo dressed in its eight directions. */
      grove: async (what?: 'sudowoodo', value?: number) => (await import('./ui/realmNatalGroveDev')).groveDev(what, value),
      /** Natal 2026's Christmas village on the Realm's plaza (`ui/realmNatalPlazaDev.ts` has what each command does): `ps.natalVila()` what it holds and what a frame of it costs, `('view')` the whole plaza over the page (`n` night, `e` the Festa, `0`-`5` the tree's stage, `l` lean, `g` geometry and lights). */
      natalVila: async (what?: 'view', opts?: { scale?: number; time?: number }) => (await import('./ui/realmNatalPlazaDev')).villageDev(what, opts),
      /** Natal 2026's solo mini games at the winter stall (`realm/games/natalGamesDev.ts` has what each command does): `ps.natalGames()` their state and the day's puzzle, `('day', '2026-12-20')`, `('puzzle', '2026-12-25')`, `('auto', true)`. */
      natalGames: async (what?: 'day' | 'puzzle' | 'auto', value?: string | boolean | null) => (await import('./realm/games/natalGamesDev')).natalGamesTools(what, value),
      /** Natal 2026's Chalé do Delibird (`ui/chaletDev.ts` has what each command does). */
      chalet: chaletDev({ ui, input, enter: () => enterRealm(null, 'chalet'), show: (make) => setScreen(make(() => showTitle())), signIn: () => chaletSignIn() }),
      /** New Year 2027's fireworks (`ui/newYearDev.ts` has what each command does): `ps.newYear('countdown')` 12 s before the device's midnight, `('show')` a first visit on January 1, `('at', 28)` that second of the live show, `('light')`, `('end')`, `('off')`; no argument prints the frame and what it drew. */
      newYear: newYearDev(() => showTitle()),
      natal: (day?: string | false) => {
        if (day !== undefined) {
          setToday(day ? new Date(`${day}T12:00-03:00`) : null)
          upcoming = planRun()
          showTitle()
        }
        const key = brasiliaDay(today())
        return { day: key, standing: christmasStanding(key), phase: christmasPhase(key), opensIn: daysToChristmas(key), daysLeft: christmasDaysLeft(key) }
      },
      /**
       * Noite das Bruxas: moves the missions' clock to an event day (`2026-10-31` by default; `ps.halloween('2026-10-22')` for the
       * countdown) and rebuilds the title; `ps.halloween(false)` goes back to now. Runs started then are haunted (dev only: the server
       * would refuse them). `ps.candies(500)` sets the candy jar; `ps.pumpkin()` puts a jack-o'-lantern 40 px to the right of the player.
       */
      halloween: (day: string | false = '2026-10-31') => {
        setToday(day ? new Date(`${day}T12:00-03:00`) : null)
        upcoming = planRun()
        void Promise.allSettled(HAUNT_DEX.map((dex) => loadSpecies(dex)))
        showTitle()
        return brasiliaDay(today())
      },
      candies: (n = 500) => {
        updateSave((s) => ({ ...s, halloween: { ...s.halloween, candies: n } }))
        showTitle()
        return n
      },
      /** `ps.ghostHunt(n)` ticks the first `n` night bosses off the Caça aos Fantasmas (one short of all by default, so the next one completes it; 0 clears it). */
      ghostHunt: (n = NIGHT_BOSSES.length - 1) => {
        const hunted = NIGHT_BOSSES.slice(0, Math.max(0, n))
        updateSave((s) => ({ ...s, halloween: { ...s.halloween, hunted } }))
        showTitle()
        return hunted
      },
      pumpkin: () => withRun((g) => g.props.push({ id: g.nextId++, cell: -1 - g.nextId, kind: 'pumpkin', x: g.player.x + 40, y: g.player.y, hp: 2, hitCooldown: 0, shake: 0 })),
      /**
       * Opens the difficulty survey over the title, whatever the runs played; `ps.survey('reset')` forgets this device's answer.
       * `ps.survey('design')` opens the one on the redesign, `('design', 'reset')` forgets its answer and first sight,
       * `('design', 'due')` also meets its thresholds, so the next page load asks by itself.
       */
      survey: (mode?: 'reset' | 'design', design?: 'reset' | 'due') => {
        endRun()
        if (mode === 'reset') return (forgetSurvey(), showTitle())
        if (mode === 'design' && design === 'reset') return (forgetDesignSurvey(), showTitle())
        if (mode === 'design' && design === 'due') return (stageDesignSurveyDue(), showTitle())
        if (mode === 'design') return setScreen(designSurveyScreen(ui, input, () => showTitle({ focus: 'survey' })))
        setScreen(surveyScreen(ui, input, () => showTitle({ focus: 'survey' })))
      },
      /**
       * The first visit's onboarding (`firstTime.ts`): prints this device's state, whether its next Play is a first run and
       * where it leads, and whether the lobby gives the tour. `ps.onboarding('tour')` or `('control')` forces the A/B arm;
       * `('reset')` forgets the onboarding (keeping the arm, `tour` if none) and plays the first visit again from the intro,
       * the save's runs and the account counting as none until a reload. `('installed')` does the same as the installed
       * app (a home screen app), whose first Play asks "Já joga?" (`installedGate`; it needs account keys).
       */
      onboarding: (cmd?: Arm | 'reset' | 'installed') => {
        if (cmd === 'installed') devInstalled = true
        if (cmd === 'reset' || cmd === 'installed') {
          const arm = firstTime().arm ?? 'tour'
          forgetFirstTime()
          updateFirstTime((s) => ({ ...s, arm }))
          devFirstRuns = loadSave().achievements.lifetime.runs
          endRun()
          showTitle({ intro: true })
        } else if (cmd) updateFirstTime((s) => ({ ...s, arm: cmd }))
        const s = firstTime()
        return { ...s, installed: installedAsk(), firstRun: firstRun(), next: firstRun() ? nextFirst(s, installedAsk()) : null, tourDue: tourDue(s, firstRuns()) }
      },
      /**
       * The lobby's install offer now, as Chromium's prompt or the iOS how-to (`'ios'`), whatever the browser
       * (with no prompt held, Instalar just closes it); `ps.install('reset')` forgets it was offered, so the next lobby asks by itself where it can.
       */
      install: (mode: 'prompt' | 'ios' | 'reset' = 'prompt') => {
        endRun()
        if (mode === 'reset') return (forgetInstallNudge(), showTitle())
        setScreen(installNudgeScreen(ui, input, mode, () => showTitle()))
      },
      /**
       * The lobby's ask for support at a milestone (`ui/supportAsk.ts`), now, whatever the save (`runs25` without an
       * argument; `nightmare`, `runs100`); `ps.supportAsk('due')` prints whether the next lobby would ask and marks it
       * asked if so, and `ps.supportAsk('reset')` forgets the milestones asked about, so the next lobby asks where the save has one.
       */
      supportAsk: (milestone: SupportMilestone | 'due' | 'reset' = 'runs25') => {
        if (milestone === 'reset') return void forgetSupportAsk()
        if (milestone === 'due') return takeSupportAsk()
        if (!SUPPORT_MILESTONES.includes(milestone)) return console.warn(`ps: one of ${SUPPORT_MILESTONES.join(', ')}`)
        endRun()
        setScreen(supportAskScreen(ui, input, milestone, () => showTitle()))
      },
      /**
       * A gem promotion's lobby campaign (`ui/promoCampaign.ts`): `ps.campaign()` opens its sheet now (the running promotion's;
       * stage another day with `ps.gems('promo', '2026-11-28')`, or `ps.date(…)`), `ps.campaign('reset')` forgets it was shown
       * (device and save), so the next lobby opens it by itself again. After the promotion's last day (`ps.gems('promo', '2026-12-01')`)
       * neither the sheet nor the Hoje card shows.
       */
      campaign: (cmd?: 'reset') => {
        if (cmd === 'reset') return void forgetCampaigns()
        const promo = livePromo()
        if (!promo) return 'No gem promotion runs on this day'
        endRun()
        setScreen(campaignScreen(ui, input, promo, 'card', { offers: () => showBoutique('shop'), close: () => showTitle() }))
      },
      /**
       * The Christmas advertisement (`ui/xmasPromo.ts`, its switches in `data/xmasPromo.ts`): `ps.xmasPromo()` opens its sheet now
       * on any day it runs (`ps.natal('2026-12-23')`), `ps.xmasPromo('reset')` forgets what the browser remembers of it, so the
       * next lobby at rest opens it by itself. The dev server answers no country: the sheet asks for it.
       */
      xmasPromo: (cmd?: 'reset') => {
        if (cmd === 'reset') return forgetPromo()
        endRun()
        setScreen(xmasPromoScreen(ui, input, 'banner', () => showTitle()))
      },
      /** The Caixa do PC over the title; `ps.card()` opens the Trainer Card's share preview. */
      pc: () => (endRun(), setScreen(showPcBox(() => showTitle()))),
      card: (partner: PlayableId = loadSave().partner) => (endRun(), setScreen(sharePreview(ui, input, trainerShare(partner), () => showTitle()))),
      /**
       * Signing in by email (`ui/emailSignIn.ts`): `ps.emailCode()` fakes Clerk's answers until a reload (`devEmailCodes`:
       * `123456` signs in as a new account with no handle, `000000` is expired, `999999` too many tries, an address
       * starting `rate@` is told to slow down) and opens the sheet on its own, as a portal's tab does; `('gate')` opens
       * the play gate (Google, Discord, email), `('coop')` co-op's door, `('fake')` only fakes and `('off')` asks Clerk again.
       */
      emailCode: (cmd: 'open' | 'gate' | 'coop' | 'fake' | 'off' = 'open') => {
        devEmailCodes(cmd !== 'off')
        if (cmd === 'fake' || cmd === 'off') return
        endRun()
        if (cmd === 'gate') return showPlayGate()
        if (cmd === 'coop') return setScreen(coopGate(ui, input, { room: null, invitedBy: null }, { play: () => showTitle(), back: () => showTitle() }))
        setScreen(emailGate(ui, input, { play: () => showTitle(), back: () => showTitle() }))
      },
      /**
       * The content creator's tag (`creator.ts`): `ps.creator('approved')` fakes the account's request in that state
       * (`none`, `pending`, `rejected`, `revoked`) and the admin desk's queue until a reload (`'off'` asks the API again);
       * then `('card')` opens the Trainer Card, `('open')` the request sheet, `('desk')` the Painel admin's Criadores tab,
       * and `ps.realm('local')` walks the in-page Realm wearing the tag (some of its bots are creators too).
       */
      creator: (cmd?: string) => {
        const card = () => trainerCardScreen(ui, input, { supporters: (back) => supportersScreen(ui, input, { play: (id) => void startRun(id), onClose: back }, null), locker: () => showTitle(), book: null }, () => showTitle())
        switch (cmd) {
          case 'none':
          case 'pending':
          case 'approved':
          case 'rejected':
          case 'revoked':
          case 'off':
            return devCreator(cmd)
          case 'card':
            return (endRun(), setScreen(card()))
          case 'open':
            return (endRun(), setScreen(creatorScreen(ui, input, () => showTitle())))
          case 'desk':
            if (!creatorFaked()) devCreator('pending')
            return (endRun(), setScreen(lazyScreen(ui, () => import('./ui/admin'), (m) => m.adminScreen(ui, input, () => showTitle(), 'creators'), () => showTitle())))
          default:
            return { request: knownCreator(), usage: "ps.creator('none' | 'pending' | 'approved' | 'rejected' | 'revoked' | 'off' | 'card' | 'open' | 'desk')" }
        }
      },
      ...biomeDevTools(() => run?.game),
      /** `ps.terrain('tower', 70, 'desert')` walks you to the nearest tower in a desert cell (any biome without the third argument). */
      terrain: (kind?: SolidKind | 'column' | 'menhir' | 'lake', dy?: number, biome?: BiomeId) => (run ? devTerrain(run.game, kind, dy, biome) : console.warn('ps: start a run first')),
      /**
       * `ps.map('archipelago')` rebuilds the running map as that archetype (and its sign shows again) and holds it
       * for the runs started until a reload; `ps.map(null)` lets the seed draw again; `ps.map()` prints the run's and the next run's.
       */
      map: (id?: MapArchetypeId | null) => {
        if (id === undefined) return { run: run?.game.terrain.archetype ?? null, next: runArchetype(upcoming.seed), held: devMap, all: MAP_ARCHETYPE_IDS }
        devMap = id
        if (id && run) {
          setDevMap(run.game, id)
          announceMap(ui, {}, run.game)
        }
        return id
      },
      /** `ps.landmark('maze')` walks you to the nearest maze (`cottage`, `tunnel`, `ruins`, `camp`; any without an argument), 60 px south of it. */
      landmark: (id?: LandmarkId, dy?: number) => (run ? devLandmark(run.game, id, dy) : console.warn('ps: start a run first')),
      weather: (id: WeatherId) => withRun((g) => setWeather(g, id)),
      /** `ps.ball(3)` drops Poké Balls 20 px to the right of the player (inside the magnet), side by side. */
      ball: (n = 1) => withRun((g) => Array.from({ length: n }, (_, i) => dropPickup(g, localPlayer(g).x + 20 + i * 6, localPlayer(g).y, 'pokeball'))),
      ...riftDevTools(() => run?.game),
      ...ultraDevTools(() => run?.game, () => showMenu(loadSave().partner, 'legends')),
      ...natalRunDevTools(() => run?.game),
      ...natalBossDevTools({ game: () => run?.game, open: () => setScreen(openBlizzardHunt(ui, input, () => showTitle())), refresh: () => showTitle() }),
      ...questDevTools(() => run?.game),
      ...rushDevTools(() => run?.game, (difficulty) => void startRushRun(loadSave().partner, difficulty), () => showMenu(loadSave().partner, 'legends')),
      ...placeDevTools(() => run?.game),
      ...seasonFindDevTools(() => run?.game, devLandmark),
      ...travelDevTools(),
      ...pathDevTools(() => run?.game, { menu: (id) => showMenu(id, 'legends'), sheet: (path) => void pathSheet(ui, input, path, { close: () => {} }) }),
      ...levelUpDevTools(() => run?.game),
      ...kitDevTools(() => run?.game),
      ...gaKitADevTools(() => run?.game),
      ...winterKitBDevTools(() => run?.game),
      ...winterKitADevTools(() => run?.game),
      ...winterKitCDevTools(() => run?.game),
      ...winterKitDDevTools(() => run?.game),
      ...gaHookDevTools(() => run?.game),
      ...eggMoveDevTools(() => run?.game),
      ...learnDevTools(() => run?.game),
      ...itemDropDevTools(() => run?.game),
      ...maxedBuildDevTools(() => run?.game),
      ...itemKitDevTools(() => run?.game),
      ...tmDevTools(() => run?.game),
      ...evoGateDevTools(() => run?.game),
      ...duoDevTools(() => run?.game),
      ...tensionDevTools(() => run?.game),
      ...hazardDevTools(() => run?.game),
      // A Legend-mode run leaves the save's partner as it was.
      ...legendDevTools(() => run?.game, (id) => {
        const partner = loadSave().partner
        void startRun(id)
        updateSave((s) => ({ ...s, partner }))
      }),
      ...captureDevTools(ui, () => Boolean(run?.game.endless)),
      ...spitterDevTools(() => run?.game, (dex) => void loadSpecies(dex).catch(() => {})),
      // Rebuilds the missions screen or the title so changes show up right away.
      ...missionDevTools(() => (screen?.el.classList.contains('title-home') ? showTitle() : screen?.el.querySelector('.missions') ? showMissions() : undefined)),
      ...devEggs,
      ...devGifts,
      ...martDevTools(() => {
        // A new outbreak plays from the next run's plan, and the title, the Mart or the select shows it.
        upcoming = planRun()
        if (ui.querySelector('.shop-sheet')) showTitle({ shop: 'shop', instant: true })
        else if (screen?.el.classList.contains('title-home')) showTitle()
        else if (screen?.el.classList.contains('partner-screen')) showMenu()
        else if (screen?.el.querySelector('.incubator')) devEggs.incubator()
      }),
    },
  })
}

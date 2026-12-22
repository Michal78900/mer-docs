// Single source of truth for versions and links used across the docs.
// Change a value here instead of editing every page that mentions it.

const github = 'https://github.com/Michal78900';

export const versions = {
	/** Unity editor version SL-CustomObjects is built for. */
	unity: '2021.3.17f1',
	/** Changeset of that Unity version, from SL-CustomObjects' ProjectSettings/ProjectVersion.txt. */
	unityRevision: '3e8111cac19d',
	/** Harmony version MER is compiled against. */
	harmony: '2.3.6',
} as const;

export const links = {
	merRepo: `${github}/MapEditorReborn`,
	merReleases: `${github}/MapEditorReborn/releases/latest`,
	merIssues: `${github}/MapEditorReborn/issues`,
	slcoRepo: `${github}/SL-CustomObjects`,
	slcoReleases: `${github}/SL-CustomObjects/releases/latest`,
	docsRepo: `${github}/mer-docs`,
	discord: 'https://discord.gg/JwAfeSd79u',
	unityHub: 'https://unity.com/download',
	/** Opens Unity Hub and starts installing the exact editor version. */
	unityHubInstall: `unityhub://${versions.unity}/${versions.unityRevision}`,
	unityArchive: `https://unity.com/releases/editor/whats-new/${versions.unity.replace(/f\d+$/, '')}`,
	harmonyZip: `https://github.com/pardeike/Harmony/releases/download/v${versions.harmony}.0/Harmony-Fat.${versions.harmony}.0.zip`,
	harmonyRepo: 'https://github.com/pardeike/Harmony',
} as const;

// Adds Rolo's Siri capture (an App Intent + App Shortcuts) to the main iOS app target.
//
// App Intents must be compiled into the app target itself so Xcode can extract their
// metadata for Siri, so the Swift lives in native/ios/ and is copied into the generated
// project on every `expo prebuild`.
const fs = require('fs');
const path = require('path');
const { IOSConfig, withDangerousMod, withXcodeProject } = require('expo/config-plugins');

const SWIFT_FILES = ['RoloCapture.swift'];

function withRoloSiri(config) {
  config = withDangerousMod(config, [
    'ios',
    async (cfg) => {
      const { projectRoot, platformProjectRoot } = cfg.modRequest;
      const projectName = IOSConfig.XcodeUtils.getProjectName(projectRoot);
      for (const file of SWIFT_FILES) {
        fs.copyFileSync(
          path.join(projectRoot, 'native', 'ios', file),
          path.join(platformProjectRoot, projectName, file)
        );
      }
      return cfg;
    },
  ]);

  config = withXcodeProject(config, (cfg) => {
    const projectName = cfg.modRequest.projectName;
    const project = cfg.modResults;
    for (const file of SWIFT_FILES) {
      const filepath = `${projectName}/${file}`;
      if (!project.hasFile(filepath)) {
        IOSConfig.XcodeUtils.addBuildSourceFileToGroup({ filepath, groupName: projectName, project });
      }
    }
    return cfg;
  });

  return config;
}

module.exports = withRoloSiri;

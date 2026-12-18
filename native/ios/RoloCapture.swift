// Siri capture for Rolo.
//
// "Hey Siri, Rolo someone" -> "Who did you meet?" -> "What's one thing to remember?"
//
// Apple doesn't let an App Shortcut phrase carry free text (a name), so Siri asks for the
// name and the association as follow-up turns. The intent runs in the background without
// opening the app, grabs the time and (if location is allowed) the nearest venue, and drops a
// small JSON file into Documents/rolo-inbox. The app imports the inbox into SQLite on launch
// and whenever it comes to the foreground. Keeping Swift out of the database keeps the schema
// in one place (TypeScript).
//
// This file is copied into the iOS app target by plugins/withRoloSiri.js on `expo prebuild`.
// Edit it here, never in ios/.

import AppIntents
import CoreLocation
import Foundation
import MapKit

// MARK: - Intent

struct AddPersonIntent: AppIntent {
  static let title: LocalizedStringResource = "Add a Name"
  static let description = IntentDescription("Save someone you just met to Rolo, with the time and place.")
  static let openAppWhenRun: Bool = false
  // Capture is write-only, so it's safe to allow from the Lock Screen without Face ID.
  static let authenticationPolicy: IntentAuthenticationPolicy = .alwaysAllowed

  @Parameter(title: "Name", requestValueDialog: IntentDialog("Who did you meet?"))
  var name: String

  @Parameter(title: "Something to remember", requestValueDialog: IntentDialog("What's one thing to remember about them?"))
  var association: String

  static var parameterSummary: some ParameterSummary {
    Summary("Add \(\.$name) to Rolo") {
      \.$association
    }
  }

  func perform() async throws -> some IntentResult & ProvidesDialog {
    let cleanName = name.trimmingCharacters(in: .whitespacesAndNewlines)
    let cleanAssociation = association.trimmingCharacters(in: .whitespacesAndNewlines)
    let metAt = Date()

    let place = await PlaceFinder.currentPlace(timeout: 4)

    let capture = Capture(
      id: UUID().uuidString.lowercased(),
      name: cleanName,
      association: cleanAssociation,
      metAt: Int64(metAt.timeIntervalSince1970 * 1000),
      place: place?.venue,
      city: place?.city,
      lat: place?.coordinate.latitude,
      lng: place?.coordinate.longitude,
      source: "siri"
    )
    try CaptureInbox.write(capture)

    if let venue = place?.venue {
      return .result(dialog: IntentDialog(stringLiteral: "Got it. \(cleanName), at \(venue)."))
    }
    return .result(dialog: IntentDialog(stringLiteral: "Got it. \(cleanName) is saved."))
  }
}

// MARK: - Siri phrases

// Every phrase must contain the app name. Users can also add their own phrase in the
// Shortcuts app, or pin "Add a Name" to the Action button.
struct RoloShortcuts: AppShortcutsProvider {
  static var appShortcuts: [AppShortcut] {
    AppShortcut(
      intent: AddPersonIntent(),
      phrases: [
        "\(.applicationName) someone",
        "\(.applicationName) a name",
        "Add a name to \(.applicationName)",
        "New name in \(.applicationName)",
        "I met someone \(.applicationName)",
      ],
      shortTitle: "Add a Name",
      systemImageName: "person.crop.rectangle.badge.plus"
    )
  }

  static let shortcutTileColor: ShortcutTileColor = .navy
}

// MARK: - Inbox

struct Capture: Codable {
  let id: String
  let name: String
  let association: String
  let metAt: Int64
  let place: String?
  let city: String?
  let lat: Double?
  let lng: Double?
  let source: String
}

enum CaptureInbox {
  static var directory: URL {
    FileManager.default.urls(for: .documentDirectory, in: .userDomainMask)[0]
      .appendingPathComponent("rolo-inbox", isDirectory: true)
  }

  static func write(_ capture: Capture) throws {
    try FileManager.default.createDirectory(at: directory, withIntermediateDirectories: true)
    let data = try JSONEncoder().encode(capture)
    // Readable after the first unlock since boot, so Siri can save from the Lock Screen.
    try data.write(
      to: directory.appendingPathComponent("\(capture.id).json"),
      options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication]
    )
  }
}

// MARK: - Place

struct FoundPlace {
  let coordinate: CLLocationCoordinate2D
  let venue: String?
  let city: String?
}

enum PlaceFinder {
  /// Best effort: never throws and never blocks Siri for longer than `timeout` seconds
  /// for the fix, plus a short venue lookup.
  static func currentPlace(timeout: TimeInterval) async -> FoundPlace? {
    let locator = await OneShotLocation()
    guard let location = await locator.fetch(timeout: timeout) else { return nil }

    var venue: String?
    let request = MKLocalPointsOfInterestRequest(center: location.coordinate, radius: 75)
    if let response = try? await MKLocalSearch(request: request).start() {
      venue = response.mapItems
        .compactMap { item -> (String, CLLocationDistance)? in
          guard let name = item.name, let itemLocation = item.placemark.location else { return nil }
          return (name, itemLocation.distance(from: location))
        }
        .min(by: { $0.1 < $1.1 })?
        .0
    }

    let placemark = try? await CLGeocoder().reverseGeocodeLocation(location).first
    if venue == nil {
      venue = placemark?.subLocality ?? placemark?.thoroughfare
    }
    return FoundPlace(coordinate: location.coordinate, venue: venue, city: placemark?.locality)
  }
}

@MainActor
final class OneShotLocation: NSObject, CLLocationManagerDelegate {
  private let manager = CLLocationManager()
  private var continuation: CheckedContinuation<CLLocation?, Never>?

  func fetch(timeout: TimeInterval) async -> CLLocation? {
    let status = manager.authorizationStatus
    guard status == .authorizedWhenInUse || status == .authorizedAlways else { return nil }

    if let recent = manager.location, recent.timestamp.timeIntervalSinceNow > -60,
       recent.horizontalAccuracy < 150 {
      return recent
    }

    return await withCheckedContinuation { continuation in
      self.continuation = continuation
      manager.delegate = self
      manager.desiredAccuracy = kCLLocationAccuracyNearestTenMeters
      manager.requestLocation()
      Task { @MainActor in
        try? await Task.sleep(nanoseconds: UInt64(timeout * 1_000_000_000))
        self.finish(self.manager.location)
      }
    }
  }

  private func finish(_ location: CLLocation?) {
    guard let continuation else { return }
    self.continuation = nil
    continuation.resume(returning: location)
  }

  nonisolated func locationManager(_ manager: CLLocationManager, didUpdateLocations locations: [CLLocation]) {
    let last = locations.last
    Task { @MainActor in self.finish(last) }
  }

  nonisolated func locationManager(_ manager: CLLocationManager, didFailWithError error: Error) {
    Task { @MainActor in self.finish(nil) }
  }
}

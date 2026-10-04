import 'package:flutter/foundation.dart';

import '../data/check_in.dart';
import '../data/check_in_api.dart';

/// The steps of the check-in flow, screens 6 to 9 and then the response.
enum CheckInStep { rating, journal, sending, response }

/// Holds a check-in while it is being filled in, and sends it.
///
/// Lives for one pass through the flow. Nothing is saved on the device: a
/// check-in exists only once the backend has it.
class CheckInController extends ChangeNotifier {
  CheckInController(this._api);

  final CheckInApi _api;

  CheckInStep _step = CheckInStep.rating;
  CheckInStep get step => _step;

  // Screen 6.

  final Map<MoodDimension, int> _ratings = {};

  int? rating(MoodDimension dimension) => _ratings[dimension];

  void rate(MoodDimension dimension, int value) {
    assert(value >= 1 && value <= 5);
    _ratings[dimension] = value;
    notifyListeners();
  }

  /// All four are mandatory (`REQ_F202`).
  bool get ratingsComplete => MoodDimension.values.every(_ratings.containsKey);

  void toJournal() {
    assert(ratingsComplete);
    _step = CheckInStep.journal;
    notifyListeners();
  }

  // Screens 7 and 8.

  String _journal = '';
  String get journal => _journal;

  set journal(String text) {
    _journal = text;
    notifyListeners();
  }

  int get words => wordCount(_journal);

  bool get journalLongEnough => words >= minimumJournalWords;

  WritingTemplate _template = WritingTemplate.freeForm;
  WritingTemplate get template => _template;

  set template(WritingTemplate value) {
    _template = value;
    notifyListeners();
  }

  void backToRating() {
    _step = CheckInStep.rating;
    notifyListeners();
  }

  // Screen 9, then the response.

  CheckInResult? _result;
  CheckInResult? get result => _result;

  Object? _error;

  /// Set when the request itself failed, so the backend may never have
  /// received the check-in. Distinct from a degraded [result], which means
  /// the entry was saved.
  Object? get error => _error;

  Future<void> submit() async {
    assert(ratingsComplete && journalLongEnough);
    _step = CheckInStep.sending;
    _result = null;
    _error = null;
    notifyListeners();
    try {
      _result = await _api.submit(
        CheckInSubmission(
          ratings: _ratings,
          journalText: _journal.trim(),
          template: _template,
        ),
      );
    } catch (e) {
      _error = e;
    }
    _step = CheckInStep.response;
    notifyListeners();
  }
}

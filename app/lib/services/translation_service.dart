import 'dart:convert';

import 'package:http/http.dart' as http;

import '../models/models.dart';

class TranslationService {
  TranslationService({String? baseUrl}) : baseUrl = baseUrl ?? 'http://localhost:8000';

  final String baseUrl;

  Future<TranslateResponse> translate(TranslateRequest request) async {
    final uri = Uri.parse('$baseUrl/translate');
    final resp = await http.post(
      uri,
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode(request.toJson()),
    );
    if (resp.statusCode >= 200 && resp.statusCode < 300) {
      final data = jsonDecode(resp.body) as Map<String, Object?>;
      return TranslateResponse.fromJson(data);
    }
    throw Exception('Translation failed: ${resp.statusCode} ${resp.body}');
  }
}
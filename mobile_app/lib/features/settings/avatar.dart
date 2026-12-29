import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:image_picker_android/image_picker_android.dart';
import 'package:image_picker_platform_interface/image_picker_platform_interface.dart';
import 'package:mime/mime.dart';

import '../../core/api_client.dart';
import '../../core/api_error.dart';

// The path of the chosen or taken photo, or null if none was
final pickAvatarProvider = Provider<Future<String?> Function(ImageSource)>((
  ref,
) {
  return (source) async {
    final platform = ImagePickerPlatform.instance;
    // The gallery screen, not the file browser, on older Android too
    if (platform is ImagePickerAndroid) platform.useAndroidPhotoPicker = true;

    // Made smaller, so that camera photos fit the server's 2 MB
    final photo = await ImagePicker().pickImage(
      source: source,
      maxWidth: 1024,
      maxHeight: 1024,
      imageQuality: 90,
      preferredCameraDevice: CameraDevice.front,
    );
    return photo?.path;
  };
});

final uploadAvatarProvider = Provider<Future<void> Function(String)>((ref) {
  final api = ref.watch(apiClientProvider);
  return (path) async {
    try {
      final form = FormData.fromMap({
        'avatar': await MultipartFile.fromFile(
          path,
          contentType: DioMediaType.parse(lookupMimeType(path) ?? 'image/jpeg'),
        ),
      });
      await api.post<void>('/auth/avatar', data: form);
    } on DioException catch (error) {
      throw ApiError.from(error);
    }
  };
});

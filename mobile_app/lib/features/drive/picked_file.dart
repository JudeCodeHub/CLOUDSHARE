import 'package:file_picker/file_picker.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:image_picker/image_picker.dart';
import 'package:image_picker_android/image_picker_android.dart';
import 'package:image_picker_platform_interface/image_picker_platform_interface.dart';

// A file on the phone that is waiting to be uploaded
typedef PickedFile = ({String name, String path, int size});

// Opens the phone's file picker; empty if nothing was chosen
final pickFilesProvider = Provider<Future<List<PickedFile>> Function()>((ref) {
  return () async {
    final files = await FilePicker.pickFiles();
    return [
      for (final file in files)
        if (file.path case final path?)
          (name: file.name, path: path, size: await file.length() ?? 0),
    ];
  };
});

// Opens the phone's gallery for photos and videos
final pickMediaProvider = Provider<Future<List<PickedFile>> Function()>((ref) {
  return () async {
    final platform = ImagePickerPlatform.instance;
    // The gallery screen, not the file browser, on older Android too
    if (platform is ImagePickerAndroid) platform.useAndroidPhotoPicker = true;

    final files = await ImagePicker().pickMultipleMedia();
    return [
      for (final file in files)
        (name: file.name, path: file.path, size: await file.length()),
    ];
  };
});

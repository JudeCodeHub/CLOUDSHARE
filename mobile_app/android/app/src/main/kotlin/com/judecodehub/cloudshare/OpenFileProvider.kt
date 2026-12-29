package com.judecodehub.cloudshare

import androidx.core.content.FileProvider

// Its own class, so it doesn't clash with a plugin's file provider
class OpenFileProvider : FileProvider()

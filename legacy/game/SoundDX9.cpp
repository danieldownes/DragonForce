// SoundDX91.cpp: implementation of the CSoundDX9 class.
//
//////////////////////////////////////////////////////////////////////

#include "SoundDX9.h"


//////////////////////////////////////////////////////////////////////
// Construction/Destruction
//////////////////////////////////////////////////////////////////////

CSoundDX9::CSoundDX9(HWND hWnd, HINSTANCE hInst )
{
  m_hInst = hInst;
  m_hWnd  = hWnd;
  //--------------------------------------------------
  CMusicManager*          m_pMusicManager          = NULL;
  CMusicSegment*          m_pMusicSegments[12]     = { NULL,NULL,NULL,NULL };
  IDirectMusicAudioPath*  m_p3DAudiopath           = NULL;
}

CSoundDX9::~CSoundDX9()
{
  SAFE_RELEASE( m_p3DAudiopath );
  for( int i=0; i<12; i++ )
    SAFE_DELETE( m_pMusicSegments[i] );
  SAFE_DELETE( m_pMusicManager );
}

HRESULT CSoundDX9::Initialise(HWND hWnd)
{
    HRESULT hr;

    m_pMusicManager = new CMusicManager();
    if( NULL == m_pMusicManager )
        return E_OUTOFMEMORY;

    if( FAILED( hr = m_pMusicManager->Initialize( hWnd) ))
       return DXTRACE_ERR_MSGBOX( TEXT("Initialize"), hr );

	// Create a 3D Audiopath. This creates a synth port that feeds a 3d buffer.
	// We can then play all segments into this buffer and directly control its
	// 3D parameters.
	IDirectMusicPerformance8* pPerformance = m_pMusicManager->GetPerformance();
	if( FAILED( hr = pPerformance->CreateStandardAudioPath( DMUS_APATH_DYNAMIC_3D, 128, 
                                                            TRUE, &m_p3DAudiopath ) ) )
        return DXTRACE_ERR_MSGBOX( TEXT("CreateStandardAudioPath"), hr );

   
    //=================================================< SET UP SOUND PATHS >
	TCHAR strMediaPath[MAX_PATH];
	// Get the applications "sounds" directory.
	GetCurrentDirectory(MAX_PATH, strMediaPath); // sound pathy
	strcat(strMediaPath, "\\Sounds\\");          // sound specific directory 
    //--------------------------------------------------<>
    if( FAILED( hr = m_pMusicManager->SetSearchDirectory( strMediaPath ) ) )
        return DXTRACE_ERR_MSGBOX( TEXT("SetSearchDirectory"), hr );
  	//--------------------------------------------------------------------<>  
    TCHAR strFileNames[13][MAX_PATH] = { TEXT("starsng.wav"),	// music for game
		                                TEXT("engine_startup.wav"), // 
		                                TEXT("pulse.wav"),	// 
										TEXT("R2_2.wav"),	// OK to jump to hyperspace
                                        TEXT("e1.wav"),     //  hyperspace
										
										TEXT("pulse.wav"),            // DUMMY 
										TEXT("dragon_raw1.wav"),      // the dragon raw  
										TEXT("dragon_hit_die1.wav"),  // the death rwa of dragon
                                        
										TEXT("collide.wav"),      // spacecraft hitting building
										TEXT("bullet_hit.wav"),   // missile hitting building

										TEXT("win_game.wav"),

		                                TEXT("lost_game.wav"),
										TEXT("pulse.wav")			// DUMMY
									
	
	};
	//-----------------------------------------------------------------
	    // Create the segments from a file
	for (DWORD dwIndex = 0;dwIndex < 12; dwIndex++)
	{
        if( FAILED( hr = m_pMusicManager->CreateSegmentFromFile( &m_pMusicSegments[dwIndex], 
                                                               strFileNames[dwIndex]  ) ) )
            return DXTRACE_ERR_MSGBOX( TEXT("CreateSegmentFromFile"), hr );
    }


    // Get the listener from the in the Audiopath.
    IDirectSound3DListener* pDSListener = NULL;
    if( FAILED( hr = m_p3DAudiopath->GetObjectInPath( 0, DMUS_PATH_PRIMARY_BUFFER, 0,
                                                      GUID_NULL, 0, IID_IDirectSound3DListener, 
                                                      (LPVOID*) &pDSListener ) ) )
        return DXTRACE_ERR_MSGBOX( TEXT("GetObjectInPath"), hr );

    // Set a new rolloff factor (1.0f is default)
    if( FAILED( hr = pDSListener->SetRolloffFactor( 0.25f, DS3D_IMMEDIATE ) ) )
        return DXTRACE_ERR_MSGBOX( TEXT("SetRolloffFactor"), hr );       

    // Release the listener since we are done with it.
    SAFE_RELEASE( pDSListener );
	//------------------------------------
    return S_OK;  
}



HRESULT CSoundDX9::StopSegment( DWORD dwIndex )
{
   HRESULT hr = S_OK; 
      hr = m_pMusicSegments[dwIndex]->Stop();
  return hr;
}

HRESULT CSoundDX9::PlaySegment( DWORD dwIndex )
{
    HRESULT hr = S_OK; 
	if( m_pMusicSegments[dwIndex] )
	{
        switch( dwIndex )
        {
        case 0: // star sng 
			
            hr = m_pMusicSegments[dwIndex]->Play( DMUS_SEGF_DEFAULT, m_p3DAudiopath );
			
            break;

        case 1:    // engine startup
        case 2:    // pulse  fire
		case 3:    // nav computer R2 unit  
		case 4: 	// sound effects
        case 5:    // hyperspace engine
        case 6:    // city music 
		case 7: 	// dragon raw

        case 8:     // spacecraft hit building 
		case 9: 	// missile hit building

		case 10: 	// game win
		case 11:     // game lost 

            hr = m_pMusicSegments[dwIndex]->Play( DMUS_SEGF_DEFAULT | DMUS_SEGF_SECONDARY, 
                                                  m_p3DAudiopath );
            break;

        
		/*	
            IDirectMusicSegment8* pSegment         = m_pMusicSegments[dwIndex]->GetSegment();
			IDirectMusicPerformance8* pPerformance = m_pMusicManager->GetPerformance();

            hr = pPerformance->PlaySegmentEx( pSegment, 0, NULL, 0, 0, 0, 
                                              m_p3DAudiopath, m_p3DAudiopath );
											  */
        }
	}

    if( FAILED(hr) )
        return DXTRACE_ERR_MSGBOX( TEXT("PlaySegmentEx"), hr );
    return S_OK;
}
//-------------------------------------------
//  Used for looping the sound segment select the segment and true for looped 
//  or false otherwise
//
HRESULT CSoundDX9::SetRepeatSegmentTF( DWORD dwIndex, boolean bLooped )
{
	HRESULT hr = S_OK; 
	if( m_pMusicSegments[dwIndex] )
	{
     if (bLooped) 
        hr = m_pMusicSegments[dwIndex]-> SetRepeats( DMUS_SEG_REPEAT_INFINITE ); // loop
  	 else
        hr = m_pMusicSegments[dwIndex]->SetRepeats( 0 ); // stop the looped sound
	}
    //--------------------------------------------------------
    if( FAILED(hr) )
        return DXTRACE_ERR_MSGBOX( TEXT("PlaySegmentEx"), hr );
    return S_OK;
}


HRESULT CSoundDX9::SetPosition( float fXPos, float fYPos, float fZPos )
{
    HRESULT hr;

	if( NULL == m_p3DAudiopath )
        return E_INVALIDARG;

	// First, get the 3D interface from the buffer by using GetObjectInPath.
	IDirectSound3DBuffer *pBuffer;
    if( FAILED( hr = m_p3DAudiopath->GetObjectInPath( DMUS_PCHANNEL_ALL, DMUS_PATH_BUFFER, 0, 
		                                              GUID_NULL, 0, IID_IDirectSound3DBuffer, 
                                                      (void **)&pBuffer ) ) )
        return DXTRACE_ERR_MSGBOX( TEXT("GetObjectInPath"), hr );

	// Then, set the coordinates and release.
	if( FAILED( hr = pBuffer->SetPosition( fXPos, fYPos, fZPos, DS3D_IMMEDIATE ) ) )
        return DXTRACE_ERR_MSGBOX( TEXT("SetPosition"), hr );

    SAFE_RELEASE( pBuffer );

    return S_OK;
}



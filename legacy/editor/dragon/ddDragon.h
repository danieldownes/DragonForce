
//-----------------------------------------------------------------------------
// ddDragon.h
// By Daniel Downes


class ddDragon
{
	public :
		ddDragon();		// Constructor.
		~ddDragon();	// Destructor.	

		
		// Functions...
		
		void Spawn(LPTSTR lpCurveFile, LPTSTR lpBaseDir);

		void Update();
		bool CheckIfDie(ddPysBoundBox3 *boundToCheck);

		void Render();

		
		// Atributes...

		ddCrvPath thePath;	// The path the dragon should follow

		int m_iHealth;		// -1 = Dead
							//  0 = Falling from sky
							// >0 = Alive

		
};




// Constructor. Sets all pointers to null.

ddDragon::ddDragon()
{
	m_iHealth = -1;
}

// Destructor. Delete the resources.

ddDragon::~ddDragon()
{
}


bool ddDragon::CheckIfDie(ddPysBoundBox3 *boundToCheck)
{
	bool bOut = false;

	return bOut;
}

// Only call this inside a 'BeginScene' and 'EndScene' pair.
void ddDragon::Render()
{

}








//#include <math.h>




class ddCrv4pBezier3
{

  private:


  public:    
	D3DXVECTOR3 ContP[4];
	D3DXVECTOR3 GetPoint(float u);		// Returns a point on the curve
  
	ddCrv4pBezier3();
	~ddCrv4pBezier3();
};

ddCrv4pBezier3::ddCrv4pBezier3()
{
	for(int i = 0; i < 4; i++)
		ContP[i] = D3DXVECTOR3(NULL, NULL, NULL);
}

ddCrv4pBezier3::~ddCrv4pBezier3()
{ 
}

D3DXVECTOR3 ddCrv4pBezier3::GetPoint(float u)
{
	D3DXVECTOR3 out;
	

/*
	out.x = pow(1.0f-u,3)*ContP[0].x + 3.0f * pow(1.0f-u,2)* ContP[1].x +3.0f*(1.0f-u) * pow(ContP[2].x,2) + pow(u,3)*ContP[3].x ;
	out.y = pow(1.0f-u,3)*ContP[0].y + 3.0f * pow(1.0f-u,2)* ContP[1].y +3.0f*(1.0f-u) * pow(ContP[2].y,2) + pow(u,3)*ContP[3].y ;
	out.z = pow(1.0f-u,3)*ContP[0].z + 3.0f * pow(1.0f-u,2)* ContP[1].z +3.0f*(1.0f-u) * pow(ContP[2].z,2) + pow(u,3)*ContP[3].z ;
*/

	// For some bizzar reason, this formule will not function correcting unless p1 ( ContP[1] ) lays at the origin.
	//  Therefore we translate all points to force p1 to be at the origin, and then translate the generated vector back


	D3DXVECTOR3 trans = ContP[1];	

	ContP[0] = ContP[0] - trans;
	ContP[1] = ContP[1] - trans;
	ContP[2] = ContP[2] - trans;
	ContP[3] = ContP[3] - trans;

	out.x = -ContP[0].x*(u*u*u) + 3.0f*ContP[0].x*(u*u) - 3.0f*ContP[0].x*u + ContP[0].x + 3.0f*ContP[1].x*(u*u) - 6.0f*ContP[1].x*u + 3.0f*ContP[1].x - 3.0f*ContP[2].x*(u*u*u) + 3.0f*ContP[2].x*(u*u) + ContP[3].x*(u*u*u);
	out.y = -ContP[0].y*(u*u*u) + 3.0f*ContP[0].y*(u*u) - 3.0f*ContP[0].y*u + ContP[0].y + 3.0f*ContP[1].y*(u*u) - 6.0f*ContP[1].y*u + 3.0f*ContP[1].y - 3.0f*ContP[2].y*(u*u*u) + 3.0f*ContP[2].y*(u*u) + ContP[3].y*(u*u*u);
	out.z = -ContP[0].z*(u*u*u) + 3.0f*ContP[0].z*(u*u) - 3.0f*ContP[0].z*u + ContP[0].z + 3.0f*ContP[1].z*(u*u) - 6.0f*ContP[1].z*u + 3.0f*ContP[1].z - 3.0f*ContP[2].z*(u*u*u) + 3.0f*ContP[2].z*(u*u) + ContP[3].z*(u*u*u);

	ContP[0] = ContP[0] + trans;
	ContP[1] = ContP[1] + trans;
	ContP[2] = ContP[2] + trans;
	ContP[3] = ContP[3] + trans;

	out = out + trans;

	return out;
}





// Define Linked List class'es

class ddCrvPathLink
{
  public:
    ddCrvPathLink *pnext;
	ddCrvPathLink *pnext2;			// An alternative curve splitting from this
    ddCrvPathLink *pprev;
	ddCrvPathLink *pprev2;			// An alternative curve joining to this
    ddCrv4pBezier3 bezier;
	bool isMain;					// When false then this curve is apart of an alternative route on the curvepath

	ddCrvPathLink();
};

ddCrvPathLink::ddCrvPathLink()
{
    pprev2 = pprev = pnext2 = pnext = NULL;
	isMain = true;
}

class ddCrvPath
{

  public:    
    void head();
    void tail();
    bool isTail();
    bool isHead();
	//bool isLast();
    void next();
    void prev();
	int selectNext(int n);
	int selectPrev(int n);
	void selectN(int n);
    void addTail();
    void remove();
    
    int listLength;						// Number if links in list

    ddCrvPathLink *curCurve;         // Pointer to current link

	D3DXVECTOR3 GetPoint(float step);		// Returns a point on the curve

  //private:
    ddCrvPathLink *phead;            // Pointer to head of list
    ddCrvPathLink *ptail;            // Pointer to tail of list

  public:    
	ddCrvPath();
	~ddCrvPath();
};

// Detail Linked List class
ddCrvPath::ddCrvPath()
{
    curCurve = phead = ptail = 0;
    listLength = 0;
}

ddCrvPath::~ddCrvPath()
{
    for(int i = 0; i < listLength - 1; i++)
	{
		remove();
	}    
}

void ddCrvPath::head()
{
    curCurve = phead;
}
void ddCrvPath::tail()
{
    curCurve = ptail;
}

bool ddCrvPath::isTail()
{
    return (curCurve == ptail);
}

bool ddCrvPath::isHead()
{
    return (curCurve == phead);
}

void ddCrvPath::next()
{
    if(!isTail()) curCurve = curCurve-> pnext;
}

void ddCrvPath::prev()
{
    if(!isHead()) curCurve = curCurve-> pprev;
}

int ddCrvPath::selectNext(int n)
{
	int i;

	selectN(n);
	if(curCurve->isMain)
	{
		for(i = n + 1; i < listLength; i++)
			next();
	}

	return i;
}

int ddCrvPath::selectPrev(int n)
{
	int i;

	selectN(n);
	if(curCurve->isMain)
	{
		for(i = n - 1; i > 0; i--)
			prev();
	}

	return i;
}

void ddCrvPath::selectN(int n)
{
	head();
	for(int i = 0; i < n; i++)
		next();	
}

void ddCrvPath::addTail()
{
    // Set up new link
    ddCrvPathLink *newLink = new ddCrvPathLink;

    listLength++;

    // Check for special case of first time call
    if(listLength == 1)
    {
        phead = ptail = curCurve = newLink;
        newLink->pnext = newLink->pprev = 0;
    }
    else
    {
        // Handle general case
        ptail->pnext = newLink;
        newLink->pprev = ptail;
        newLink->pnext = 0;
        ptail = curCurve = newLink;
    }
}

void ddCrvPath::remove()
{
    // General activity
    ddCrvPathLink *plink = curCurve;              // The link to remove
    if(listLength < 1) return;      // Error check
    listLength--;

    // If this is the only link in the list...
    if(listLength == 0)
    {
        curCurve = phead = ptail = 0;
    }

    // If this is the tail, back up the tail to precious link
    if(isTail()) ptail = ptail->pprev;

    // If this is the head, move head up to the next link
    if(isHead()) phead = phead->pnext;

    // Excise current link
    if(curCurve->pprev)
        curCurve->pprev->pnext = curCurve->pnext;
    if(curCurve->pnext)
        curCurve->pnext->pprev = curCurve->pprev;

    // Reset current link and delete
    if(curCurve->pnext)
        curCurve = curCurve->pnext;
    else
        curCurve = curCurve->pprev;

    delete plink;
}

